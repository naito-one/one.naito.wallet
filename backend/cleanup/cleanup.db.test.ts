import { eq, inArray, sql, TransactionRollbackError } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { randomBytes } from 'node:crypto'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { db, subscriber, type Executor } from '../db/database'
import { paymentsOn } from '../deposits/providers'
import {
  accounts,
  btcpayInvoices,
  budgetAmounts,
  budgetLabels,
  budgets,
  categories,
  deposits,
  domainStorage,
  payrexxTokenDeletions,
  payrexxTransactions,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  records,
  recordLabels,
  sessions,
  statsActive,
  statsFailures,
  statsRequests,
  storeSubscriptions,
  supportProofs,
  users,
  walletGrants,
  wallets,
} from '../db/schema'
import { acceptWrites } from '../sync/engine'
import { storageUsage } from '../sync/storage'
import { createDrizzleSyncStore } from '../sync/store'
import { categoriesSync } from '../sync/tables/categories'
import { walletDomain } from '../sync/tables/domains'
import {
  caller,
  createFixtures,
  LATER,
  untilBlocked,
} from '../sync/tables/fixtures'
import { CLEANUP_LOCK, cleanUp } from './cleanup.service'

/**
 * Run `test` in a transaction, then roll it back
 */
async function rolledBack(test: (tx: Executor) => Promise<void>) {
  try {
    await db.transaction(async (tx) => {
      await test(tx)
      tx.rollback()
    })
  } catch (err) {
    if (!(err instanceof TransactionRollbackError)) {
      throw err
    }
  }
}

/**
 * Soft delete a row the way a client does, with a newer `op_time`
 */
async function softDelete(
  tx: Executor,
  table: PgTable & { id: PgColumn; deleted: PgColumn; opTime: PgColumn },
  id: string,
) {
  await tx
    .update(table)
    .set({ deleted: true, opTime: LATER } as never)
    .where(eq(table.id, id))
}

/**
 * Get the database's clock. Every row stored before it counts as older than the retention period
 */
async function now(tx: Executor): Promise<Date> {
  // `synced_at` keeps microseconds, but a `Date` only keeps milliseconds. we wait one millisecond so that every row stored before this call is older than the returned time
  await tx.execute(sql`SELECT pg_sleep(0.001)`)
  const { rows } = await tx.execute<{ now: Date }>(
    sql`SELECT clock_timestamp() AS now`,
  )
  return new Date(rows[0]!.now)
}

async function ids(
  tx: Executor,
  table: PgTable & { id: PgColumn },
  wanted: string[],
): Promise<string[]> {
  const rows = await tx
    .select({ id: table.id })
    .from(table)
    .where(inArray(table.id, wanted))
  return rows.map((row) => row.id as string).sort()
}

/**
 * Create a wallet owned by a new user, with an account and a category
 */
async function ownedWallet(fixtures: ReturnType<typeof createFixtures>) {
  const owner = await fixtures.user()
  const walletId = await fixtures.wallet()
  await fixtures.grant({ userId: owner, walletId, grantedBy: owner })
  const account = await fixtures.account(walletId)
  const category = await fixtures.category(walletId)
  return { owner, walletId, account, category }
}

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

describe('cleanUp', () => {
  it('hard deletes a wallet deleted more than 90 days ago, with everything in it', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      const record = await fixtures.record(account.id, category.id)
      // both references have ON DELETE SET NULL, so the cascade may update the record before it deletes it
      const payment = await fixtures.planned(account.id, category.id)
      const debt = await fixtures.debt(walletId)
      await tx
        .update(records)
        .set({ plannedId: payment.id, debtId: debt.id, opTime: LATER })
        .where(eq(records.id, record.id))
      await softDelete(tx, wallets, walletId)
      const cutoff = await now(tx)

      expect(await cleanUp(tx, cutoff)).toBe(true)

      expect(await ids(tx, wallets, [walletId])).toEqual([])
      expect(await ids(tx, records, [record.id])).toEqual([])
    })
  })

  it('keeps a wallet deleted less than 90 days ago, with everything in it', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const cutoff = await now(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      const record = await fixtures.record(account.id, category.id)
      await softDelete(tx, wallets, walletId)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, wallets, [walletId])).toEqual([walletId])
      expect(await ids(tx, records, [record.id])).toEqual([record.id])
    })
  })

  it('hard deletes a wallet nobody claimed in 90 days', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const unclaimed = await fixtures.wallet()
      const cutoff = await now(tx)
      const recent = await fixtures.wallet()

      await cleanUp(tx, cutoff)

      expect(await ids(tx, wallets, [unclaimed, recent])).toEqual([recent])
    })
  })

  it('keeps a wallet whose only grant is deleted, since the deletion has to reach its holder', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const owner = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({
        userId: owner,
        walletId,
        grantedBy: owner,
        deleted: true,
      })
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, wallets, [walletId])).toEqual([walletId])
    })
  })

  it('hard deletes the records of an account deleted more than 90 days ago, and keeps the account and its planned payments', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      const other = await fixtures.account(walletId)
      const record = await fixtures.record(account.id, category.id)
      const payment = await fixtures.planned(account.id, category.id)
      // the other half of a transfer made from the planned payment, in an account that stays
      const kept = await fixtures.record(other.id, category.id)
      await tx
        .update(records)
        .set({ plannedId: payment.id, opTime: LATER })
        .where(eq(records.id, kept.id))
      await softDelete(tx, accounts, account.id)
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, accounts, [account.id])).toEqual([account.id])
      expect(await ids(tx, records, [record.id, kept.id])).toEqual([kept.id])
      expect(await ids(tx, planned, [payment.id])).toEqual([payment.id])
    })
  })

  it('hard deletes the entries and label links of planned payments, records and labels deleted more than 90 days ago', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      const deletedPayment = await fixtures.planned(account.id, category.id)
      const deletedRecord = await fixtures.record(account.id, category.id)
      const deletedLabel = await fixtures.label(walletId)
      const payment = await fixtures.planned(account.id, category.id)
      const record = await fixtures.record(account.id, category.id)
      const label = await fixtures.label(walletId)
      const entry = await fixtures.plannedEntry(deletedPayment.id)
      const ofDeletedPayment = await fixtures.plannedLabel(
        deletedPayment.id,
        label.id,
      )
      const ofDeletedRecord = await fixtures.recordLabel(
        deletedRecord.id,
        label.id,
      )
      const toDeletedLabel = await fixtures.recordLabel(
        record.id,
        deletedLabel.id,
      )
      const plannedToDeletedLabel = await fixtures.plannedLabel(
        payment.id,
        deletedLabel.id,
      )
      const keptRecordLink = await fixtures.recordLabel(record.id, label.id)
      const keptPlannedLink = await fixtures.plannedLabel(payment.id, label.id)
      await softDelete(tx, planned, deletedPayment.id)
      await softDelete(tx, records, deletedRecord.id)
      await softDelete(tx, labels, deletedLabel.id)
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, plannedEntries, [entry.id])).toEqual([])
      expect(
        await ids(tx, plannedLabels, [
          ofDeletedPayment.id,
          plannedToDeletedLabel.id,
          keptPlannedLink.id,
        ]),
      ).toEqual([keptPlannedLink.id])
      expect(
        await ids(tx, recordLabels, [
          ofDeletedRecord.id,
          toDeletedLabel.id,
          keptRecordLink.id,
        ]),
      ).toEqual([keptRecordLink.id])
      expect(
        await ids(tx, planned, [deletedPayment.id, payment.id]),
      ).toHaveLength(2)
      expect(
        await ids(tx, records, [deletedRecord.id, record.id]),
      ).toHaveLength(2)
      expect(await ids(tx, labels, [deletedLabel.id])).toEqual([
        deletedLabel.id,
      ])
    })
  })

  it('hard deletes the amounts and label links of budgets and labels deleted more than 90 days ago', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, category } = await ownedWallet(fixtures)
      const deletedBudget = await fixtures.budget(walletId, category.id)
      const budget = await fixtures.budget(walletId)
      const label = await fixtures.label(walletId)
      const deletedLabel = await fixtures.label(walletId)
      const amount = await fixtures.budgetAmount(deletedBudget.id)
      const keptAmount = await fixtures.budgetAmount(budget.id)
      const ofDeletedBudget = await fixtures.budgetLabel(
        deletedBudget.id,
        label.id,
      )
      const toDeletedLabel = await fixtures.budgetLabel(
        budget.id,
        deletedLabel.id,
      )
      const keptLink = await fixtures.budgetLabel(budget.id, label.id)
      await softDelete(tx, budgets, deletedBudget.id)
      await softDelete(tx, labels, deletedLabel.id)
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, budgetAmounts, [amount.id, keptAmount.id])).toEqual([
        keptAmount.id,
      ])
      expect(
        await ids(tx, budgetLabels, [
          ofDeletedBudget.id,
          toDeletedLabel.id,
          keptLink.id,
        ]),
      ).toEqual([keptLink.id])
      expect(
        await ids(tx, budgets, [deletedBudget.id, budget.id]),
      ).toHaveLength(2)
    })
  })

  it('keeps the records, planned payments and subcategories of a deleted category, since the user still sees them', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      const record = await fixtures.record(account.id, category.id)
      const payment = await fixtures.planned(account.id, category.id)
      const child = await fixtures.category(walletId)
      await tx
        .update(categories)
        .set({ categoryId: category.id, opTime: LATER })
        .where(eq(categories.id, child.id))
      await softDelete(tx, categories, category.id)
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, records, [record.id])).toEqual([record.id])
      expect(await ids(tx, planned, [payment.id])).toEqual([payment.id])
      expect(await ids(tx, categories, [category.id, child.id])).toHaveLength(2)
    })
  })

  it('keeps every deleted row whose parent is not deleted, so last-write-wins can still refuse a stale edit of it', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { account, category, walletId, owner } = await ownedWallet(fixtures)
      const record = await fixtures.record(account.id, category.id)
      const emptyAccount = await fixtures.account(walletId)
      const peer = await fixtures.user()
      const revoked = await fixtures.grant({
        userId: peer,
        walletId,
        grantedBy: owner,
        deleted: true,
      })
      await softDelete(tx, records, record.id)
      await softDelete(tx, accounts, emptyAccount.id)
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      expect(await ids(tx, records, [record.id])).toEqual([record.id])
      expect(await ids(tx, accounts, [emptyAccount.id])).toEqual([
        emptyAccount.id,
      ])
      expect(await ids(tx, walletGrants, [revoked.id])).toEqual([revoked.id])
    })
  })

  it('deletes expired sessions and keeps the others', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const user = await fixtures.user()
      const expired = await fixtures.session(
        user,
        DateTime.utc().minus({ seconds: 1 }).toJSDate(),
      )
      const active = await fixtures.session(user)

      await cleanUp(tx, await now(tx))

      expect(await ids(tx, sessions, [expired, active])).toEqual([active])
    })
  })

  it('hard deletes a deposit 90 days after its next payment was due, whatever its account', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const insert = async (
        name: string,
        recurringInterval: number | null,
        updatedDaysAgo: number,
        credited = recurringInterval !== null,
      ) => {
        const [row] = await tx
          .insert(deposits)
          .values({
            // paid for a year, so the cleanup keeps the account
            userId: await fixtures.user(),
            transactionId: name,
            recurringInterval,
            credited,
            updatedOn: DateTime.utc()
              .minus({ days: updatedDaysAgo })
              .toISODate(),
          })
          .returning({ id: deposits.id })
        return row!.id
      }
      const unpaid = await insert('unpaid', null, 91)
      const fresh = await insert('fresh', null, 89)
      // 3 months and 90 days are 179 to 182 days, 36 months and 90 days at least 1185
      const stopped = await insert('stopped', 3, 190)
      const running = await insert('running', 3, 170)
      const slow = await insert('every 3 years', 36, 1150)
      // the first payment of a recurring deposit is due the day it was created
      const neverPaid = await insert('never paid', 3, 91, false)
      const waiting = await insert('waiting', 3, 89, false)

      await cleanUp(tx, await now(tx))

      expect(
        await ids(tx, deposits, [
          unpaid,
          fresh,
          stopped,
          running,
          slow,
          neverPaid,
          waiting,
        ]),
      ).toEqual([fresh, running, slow, waiting].sort())
    })
  })

  it('hard deletes a deposit once its Payrexx payment page has expired unpaid, since Payrexx never reports it', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const insert = async (
        name: string,
        createdDaysAgo: number,
        gatewayId: number | null,
      ) => {
        const [row] = await tx
          .insert(deposits)
          .values({
            userId: await fixtures.user(),
            transactionId: name,
            gatewayId,
            updatedOn: DateTime.utc()
              .minus({ days: createdDaysAgo })
              .toISODate(),
          })
          .returning({ id: deposits.id })
        return row!.id
      }
      const expired = await insert('expired', 2, 1)
      // a page created late yesterday takes a payment until late today
      const payable = await insert('payable', 1, 2)
      const bank = await insert('bank', 2, null)

      await cleanUp(tx, await now(tx))

      expect(await ids(tx, deposits, [expired, payable, bank])).toEqual(
        [payable, bank].sort(),
      )
    })
  })

  it('deletes an account a year after its paid time ended, with the wallets it owns, unless support lets it read', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const ago = (days: number) => DateTime.utc().minus({ days }).toJSDate()
      const expired = await fixtures.user({ paidUntil: ago(366) })
      const owned = await fixtures.wallet()
      await fixtures.grant({
        userId: expired,
        walletId: owned,
        grantedBy: expired,
      })
      const recent = await fixtures.user({ paidUntil: ago(364) })
      const reading = await fixtures.user({
        paidUntil: ago(366),
        readableUntil: DateTime.utc().plus({ days: 1 }).toJSDate(),
      })

      await cleanUp(tx, await now(tx))

      expect(await ids(tx, users, [expired, recent, reading])).toEqual(
        [recent, reading].sort(),
      )
      expect(await ids(tx, wallets, [owned])).toEqual([])
    })
  })

  it('deletes an account that never paid 30 days after it signed up, with the wallets it owns, unless a payment is on its way', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const ago = (days: number) => DateTime.utc().minus({ days }).toJSDate()
      const neverPaid = await fixtures.user({ createdAt: ago(31) })
      const owned = await fixtures.wallet()
      await fixtures.grant({
        userId: neverPaid,
        walletId: owned,
        grantedBy: neverPaid,
      })
      const recent = await fixtures.user({ createdAt: ago(29) })
      // a refund gives an account that never paid a `paidUntil`, so the cleanup deletes it a year after that date
      const refunded = await fixtures.user({
        createdAt: ago(31),
        paidUntil: ago(8),
      })
      // such as a bank transfer still on its way
      const paying = await fixtures.user({ createdAt: ago(31) })
      await tx
        .insert(deposits)
        .values({ userId: paying, transactionId: 'transfer on its way' })

      await cleanUp(tx, await now(tx))

      expect(
        await ids(tx, users, [neverPaid, recent, refunded, paying]),
      ).toEqual([recent, refunded, paying].sort())
      expect(await ids(tx, wallets, [owned])).toEqual([])
    })
  })

  it('deletes no account on a server without a payment provider', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const ago = (days: number) => DateTime.utc().minus({ days }).toJSDate()
      const expired = await fixtures.user({ paidUntil: ago(366) })
      const neverPaid = await fixtures.user({ createdAt: ago(31) })
      vi.mocked(paymentsOn).mockReturnValue(false)

      await cleanUp(tx, await now(tx))

      expect(await ids(tx, users, [expired, neverPaid])).toEqual(
        [expired, neverPaid].sort(),
      )
    })
  })

  it('queues the Payrexx tokens of the accounts it deletes', async () => {
    await rolledBack(async (tx) => {
      const userId = await createFixtures(tx).user({
        paidUntil: DateTime.utc().minus({ days: 366 }).toJSDate(),
      })
      const tokenId = 900003
      await tx.insert(deposits).values({
        userId,
        transactionId: 'expired account',
        recurringInterval: 3,
        tokenId,
      })

      await cleanUp(tx, await now(tx))

      expect(
        await tx
          .select()
          .from(payrexxTokenDeletions)
          .where(eq(payrexxTokenDeletions.tokenId, tokenId)),
      ).toEqual([{ tokenId }])
    })
  })

  it('keeps an account whose store subscription still counts, whatever its web paid time', async () => {
    await rolledBack(async (tx) => {
      const userId = await createFixtures(tx).user({
        paidUntil: DateTime.utc().minus({ days: 400 }).toJSDate(),
      })
      await tx.insert(storeSubscriptions).values({
        id: 'running',
        store: 'google',
        userId,
        expiresAt: DateTime.utc().plus({ days: 30 }).toJSDate(),
      })

      await cleanUp(tx, await now(tx))

      expect(await ids(tx, users, [userId])).toEqual([userId])
    })
  })

  it('moves a store subscription into paidUntil once its grace period ended, a few days earlier and at midnight, and forgets it', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const userId = await fixtures.user({ paidUntil: null })
      const graceUserId = await fixtures.user({ paidUntil: null })
      const ended = DateTime.utc().minus({ days: 8 }).toJSDate()
      const inGrace = DateTime.utc().minus({ days: 6 }).toJSDate()
      await tx.insert(storeSubscriptions).values([
        { id: 'ended', store: 'apple', userId, expiresAt: ended },
        {
          id: 'in grace',
          store: 'google',
          userId: graceUserId,
          expiresAt: inGrace,
        },
      ])

      await cleanUp(tx, await now(tx))

      const [user] = await tx
        .select({ paidUntil: users.paidUntil })
        .from(users)
        .where(eq(users.id, userId))
      const paidUntil = DateTime.fromJSDate(user!.paidUntil!, { zone: 'utc' })
      expect(paidUntil.equals(paidUntil.startOf('day'))).toBe(true)
      expect(paidUntil.toJSDate() <= ended).toBe(true)
      expect(
        paidUntil.toJSDate() >
          DateTime.fromJSDate(ended).minus({ days: 8 }).toJSDate(),
      ).toBe(true)
      expect(
        (
          await tx
            .select({ id: storeSubscriptions.id })
            .from(storeSubscriptions)
        )
          .map(({ id }) => id)
          .filter((id) => id === 'ended' || id === 'in grace'),
      ).toEqual(['in grace'])
    })
  })

  it('keeps the later web paid time when it moves a store subscription into paidUntil', async () => {
    await rolledBack(async (tx) => {
      const paidUntil = DateTime.utc().plus({ days: 30 }).toJSDate()
      const userId = await createFixtures(tx).user({ paidUntil })
      await tx.insert(storeSubscriptions).values({
        id: 'ended',
        store: 'apple',
        userId,
        expiresAt: DateTime.utc().minus({ days: 8 }).toJSDate(),
      })

      await cleanUp(tx, await now(tx))

      const [user] = await tx
        .select({ paidUntil: users.paidUntil })
        .from(users)
        .where(eq(users.id, userId))
      expect(user!.paidUntil).toEqual(paidUntil)
    })
  })

  it('forgets the support proofs nobody took within 30 days', async () => {
    await rolledBack(async (tx) => {
      const userId = await createFixtures(tx).user()
      await tx.insert(supportProofs).values([
        {
          code: 'OLD',
          userId,
          createdAt: DateTime.utc().minus({ days: 31 }).toJSDate(),
        },
        {
          code: 'FRESH',
          userId,
          createdAt: DateTime.utc().minus({ days: 29 }).toJSDate(),
        },
      ])

      await cleanUp(tx, await now(tx))

      const kept = await tx
        .select({ code: supportProofs.code })
        .from(supportProofs)
        .where(eq(supportProofs.userId, userId))
      expect(kept).toEqual([{ code: 'FRESH' }])
    })
  })

  it('forgets handled Payrexx transactions after 30 days, and BTCPay invoices 30 days after BTCPay stops watching them', async () => {
    await rolledBack(async (tx) => {
      const daysAgo = (days: number) =>
        DateTime.utc().minus({ days }).toJSDate()
      await tx.insert(payrexxTransactions).values([
        { id: 900001, handledAt: daysAgo(31) },
        { id: 900002, handledAt: daysAgo(29) },
      ])
      await tx.insert(btcpayInvoices).values([
        { id: 'forgotten', settled: 1200, monitoringEnd: daysAgo(31) },
        { id: 'remembered', settled: 1200, monitoringEnd: daysAgo(29) },
      ])

      await cleanUp(tx, await now(tx))

      const transactions = await tx
        .select({ id: payrexxTransactions.id })
        .from(payrexxTransactions)
        .where(inArray(payrexxTransactions.id, [900001, 900002]))
      expect(transactions).toEqual([{ id: 900002 }])
      const invoices = await tx
        .select({ id: btcpayInvoices.id })
        .from(btcpayInvoices)
        .where(inArray(btcpayInvoices.id, ['forgotten', 'remembered']))
      expect(invoices).toEqual([{ id: 'remembered' }])
    })
  })

  it('forgets the dashboard totals after 2 years', async () => {
    await rolledBack(async (tx) => {
      const old = DateTime.utc().minus({ years: 2, days: 1 })
      const recent = DateTime.utc().minus({ years: 2 }).plus({ days: 1 })
      const hours = [old, recent].map((date) => date.startOf('hour').toJSDate())
      const days = [old, recent].map((date) => date.toISODate()!)
      await tx
        .insert(statsRequests)
        .values(hours.map((hour) => ({ hour, status: 299, count: 1 })))
      await tx
        .insert(statsActive)
        .values(hours.map((hour) => ({ hour, sessions: 1, accounts: 1 })))
      await tx.insert(statsFailures).values(
        days.map((day) => ({
          day,
          source: 'cleanup test',
          status: 0,
          count: 1,
        })),
      )

      await cleanUp(tx, await now(tx))

      const requests = await tx
        .select({ hour: statsRequests.hour })
        .from(statsRequests)
        .where(inArray(statsRequests.hour, hours))
      expect(requests).toEqual([{ hour: hours[1] }])
      const active = await tx
        .select({ hour: statsActive.hour })
        .from(statsActive)
        .where(inArray(statsActive.hour, hours))
      expect(active).toEqual([{ hour: hours[1] }])
      const failures = await tx
        .select({ day: statsFailures.day })
        .from(statsFailures)
        .where(eq(statsFailures.source, 'cleanup test'))
      expect(failures).toEqual([{ day: days[1] }])
    })
  })

  it('counts the storage of a wallet again after hard deleting some of its rows', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { walletId, account, category } = await ownedWallet(fixtures)
      await fixtures.record(account.id, category.id)
      await softDelete(tx, accounts, account.id)
      // the trigger counted the records. The cleanup deletes them without counting
      await tx.insert(domainStorage).values({ domainId: walletId, bytes: 1e7 })
      const cutoff = await now(tx)

      await cleanUp(tx, cutoff)

      const { rows } = await tx.execute<{ bytes: number }>(sql`
        SELECT (SELECT sum(pg_column_size(a.*)) FROM accounts a WHERE wallet_id = ${walletId})
          + (SELECT sum(pg_column_size(c.*)) FROM categories c WHERE wallet_id = ${walletId}) AS bytes
      `)
      const [counted] = await tx
        .select({ bytes: domainStorage.bytes })
        .from(domainStorage)
        .where(eq(domainStorage.domainId, walletId))
      expect(counted!.bytes).toBe(Number(rows[0]!.bytes))
    })
  })

  it('includes the rows of a batch that commits while it counts the wallet again', async () => {
    // committed, so the batch's connection sees them
    const fixtures = createFixtures()
    try {
      const { owner, walletId, account, category } = await ownedWallet(fixtures)
      await fixtures.record(account.id, category.id)
      await softDelete(db, accounts, account.id)
      const cutoff = await now(db)
      let cleaning: Promise<boolean> | undefined

      await db.transaction(async (tx) => {
        await acceptWrites(
          walletDomain,
          caller(owner),
          walletId,
          [
            {
              table: categoriesSync.name,
              rows: [
                {
                  id: crypto.randomUUID(),
                  walletId,
                  payload: randomBytes(2000).toString('base64'),
                  cipherSuite: 'suite',
                  opTime: LATER,
                  deleted: false,
                },
              ],
            },
          ],
          createDrizzleSyncStore(tx),
          { storageUsage },
        )
        cleaning = cleanUp(db, cutoff)
        // the batch holds the wallet's counter until it commits
        await untilBlocked(tx)
      })
      await cleaning

      const { rows } = await db.execute<{ bytes: number }>(sql`
        SELECT (SELECT sum(pg_column_size(a.*)) FROM accounts a WHERE wallet_id = ${walletId})
          + (SELECT sum(pg_column_size(c.*)) FROM categories c WHERE wallet_id = ${walletId}) AS bytes
      `)
      const [counted] = await db
        .select({ bytes: domainStorage.bytes })
        .from(domainStorage)
        .where(eq(domainStorage.domainId, walletId))
      expect(counted!.bytes).toBe(Number(rows[0]!.bytes))
    } finally {
      await fixtures.cleanup()
    }
  })

  it('deletes the storage counter of a wallet or user that no longer exists', async () => {
    await rolledBack(async (tx) => {
      const fixtures = createFixtures(tx)
      const { owner, walletId } = await ownedWallet(fixtures)
      const gone = crypto.randomUUID()
      await tx.insert(domainStorage).values([
        { domainId: walletId, bytes: 1 },
        { domainId: owner, bytes: 1 },
        { domainId: gone, bytes: 1 },
      ])

      await cleanUp(tx, await now(tx))

      const kept = await tx
        .select({ domainId: domainStorage.domainId })
        .from(domainStorage)
        .where(inArray(domainStorage.domainId, [walletId, owner, gone]))
      expect(kept.map(({ domainId }) => domainId).sort()).toEqual(
        [walletId, owner].sort(),
      )
    })
  })

  it('skips the run while another node is cleaning up', async () => {
    await db.transaction(async (other) => {
      await other.execute(sql`SELECT pg_advisory_xact_lock(${CLEANUP_LOCK})`)

      expect(await cleanUp(db, new Date())).toBe(false)
    })
  })
})
