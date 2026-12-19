import {
  and,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  notExists,
  or,
  sql,
} from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import { db, type Executor } from '../db/database'
import {
  BTCPAY_RETENTION,
  DEPOSIT_RETENTION,
  PAYREXX_RETENTION,
} from '../deposits/deposits.service'
import {
  accounts,
  btcpayInvoices,
  budgetAmounts,
  budgetLabels,
  budgets,
  deposits,
  labels,
  payrexxTransactions,
  planned,
  plannedEntries,
  plannedLabels,
  plannedShares,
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
import { PAGE_VALIDITY } from '../deposits/payrexx'
import { paymentsOn } from '../deposits/providers'
import { ACCOUNT_RETENTION, NEVER_PAID_RETENTION } from '../lib/shared'
import { STATS_RETENTION } from '../stats/stats.service'
import { foldEndedSubscriptions } from '../stores/stores.service'
import { forgetGoneDomains, recountWallets } from '../sync/storage'
import { PROOF_RETENTION, removeAccount } from '../users/users.service'

/**
 * How long a deleted parent keeps its children, and an unclaimed wallet waits for its claim, in ms
 *
 * Long enough for the client that deleted the parent, or uploaded the wallet, to have finished its uploads
 */
export const RETENTION = Duration.fromObject({ days: 90 }).toMillis()

/**
 * Key of the Postgres advisory lock a cleanup run holds, so only one backend node runs it at a time
 */
export const CLEANUP_LOCK = 0x6e74_3163 // "nt1c"

/**
 * Hard delete the rows no client can bring back, the expired sessions, the deposits nobody pays any more or whose payment page expired unpaid, the support proofs nobody took, the dashboard totals older than `STATS_RETENTION`, and the accounts that stopped paying, unless payments are off. An account is deleted `ACCOUNT_RETENTION` after its paid time ended, or `NEVER_PAID_RETENTION` after it signed up if it never paid and has no deposit
 *
 * A store subscription that ended more than `GRACE_PERIOD` ago is forgotten. Its end date moves into `users.paidUntil`, rounded down
 *
 * A deleted row whose parent isn't deleted stays as a tombstone, so last-write-wins can still refuse a stale edit of it. Every step is idempotent
 *
 * @param cutoff Rows stored before it count as older than `RETENTION`
 * @returns False if another node was already running the cleanup
 */
export async function cleanUp(
  executor: Executor = db,
  cutoff = new Date(Date.now() - RETENTION),
): Promise<boolean> {
  return executor.transaction(async (tx) => {
    const { rows } = await tx.execute<{ locked: boolean }>(
      sql`SELECT pg_try_advisory_xact_lock(${CLEANUP_LOCK}) AS locked`,
    )
    if (!rows[0]?.locked) {
      return false
    }

    // before looking for expired accounts, so an ended store subscription already counts in `paidUntil`
    await foldEndedSubscriptions(tx)

    // without payments nobody can pay, so no account expires
    if (paymentsOn()) {
      // we lock the accounts and check them again under the lock, so a payment arriving meanwhile keeps its account
      // removeAccount also deletes the wallets each account owns, shared ones included. the Payrexx tokens and Google Play subscriptions stay queued, and the renewal timer handles them
      const expiredAccounts = await tx
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            or(
              lt(users.paidUntil, new Date(Date.now() - ACCOUNT_RETENTION)),
              // a deposit may be a payment on its way, such as a bank transfer
              and(
                isNull(users.paidUntil),
                lt(
                  users.createdAt,
                  new Date(Date.now() - NEVER_PAID_RETENTION),
                ),
                notExists(
                  tx
                    .select({ id: deposits.id })
                    .from(deposits)
                    .where(eq(deposits.userId, users.id)),
                ),
              ),
            ),
            or(
              isNull(users.readableUntil),
              lt(users.readableUntil, new Date()),
            ),
            notExists(
              tx
                .select({ id: storeSubscriptions.id })
                .from(storeSubscriptions)
                .where(eq(storeSubscriptions.userId, users.id)),
            ),
          ),
        )
        .for('update')
      for (const { id } of expiredAccounts) {
        await removeAccount(tx, id)
      }
    }

    // a deleted wallet can't come back. a write to it needs a live grant, and uploading its row again only creates an unclaimed wallet
    // its contents go through ON DELETE CASCADE
    await tx
      .delete(wallets)
      .where(and(eq(wallets.deleted, true), lt(wallets.syncedAt, cutoff)))
    // such as a client that stopped between uploading the wallet and its grant
    await tx
      .delete(wallets)
      .where(
        and(
          lt(wallets.syncedAt, cutoff),
          notExists(
            tx
              .select({ id: walletGrants.id })
              .from(walletGrants)
              .where(eq(walletGrants.walletId, wallets.id)),
          ),
        ),
      )

    // the children of a deleted account, planned payment, budget, record or label. clients hide a row under a deleted parent, so a stale edit of one stays out of sight
    // a deleted category's children stay. deleting a category moves them, and a record left in it shows as an unknown category
    // a deleted account's planned payments stay too. the other half of a transfer made from one still references it, and nulling that reference would break the record's seal
    // the deleted rows return their parents, through which we find the wallets to count again
    // a label link's label is in the same wallet as its record, planned payment or budget
    const deletedRecords = await tx
      .delete(records)
      .where(inArray(records.accountId, expired(tx, accounts, cutoff)))
      .returning({ accountId: records.accountId })
    const deletedPlanned = expired(tx, planned, cutoff)
    const deletedLabels = expired(tx, labels, cutoff)
    const deletedEntries = await tx
      .delete(plannedEntries)
      .where(inArray(plannedEntries.plannedId, deletedPlanned))
      .returning({ plannedId: plannedEntries.plannedId })
    const deletedShares = await tx
      .delete(plannedShares)
      .where(inArray(plannedShares.plannedId, deletedPlanned))
      .returning({ plannedId: plannedShares.plannedId })
    const deletedPlannedLabels = await tx
      .delete(plannedLabels)
      .where(
        or(
          inArray(plannedLabels.plannedId, deletedPlanned),
          inArray(plannedLabels.labelId, deletedLabels),
        ),
      )
      .returning({ labelId: plannedLabels.labelId })
    const deletedBudgets = expired(tx, budgets, cutoff)
    const deletedAmounts = await tx
      .delete(budgetAmounts)
      .where(inArray(budgetAmounts.budgetId, deletedBudgets))
      .returning({ budgetId: budgetAmounts.budgetId })
    const deletedBudgetLabels = await tx
      .delete(budgetLabels)
      .where(
        or(
          inArray(budgetLabels.budgetId, deletedBudgets),
          inArray(budgetLabels.labelId, deletedLabels),
        ),
      )
      .returning({ budgetId: budgetLabels.budgetId })
    const deletedRecordLabels = await tx
      .delete(recordLabels)
      .where(
        or(
          inArray(recordLabels.recordId, expired(tx, records, cutoff)),
          inArray(recordLabels.labelId, deletedLabels),
        ),
      )
      .returning({ labelId: recordLabels.labelId })
    await recountWallets(
      await walletsOf(tx, {
        accountIds: deletedRecords.map(({ accountId }) => accountId),
        plannedIds: [...deletedEntries, ...deletedShares].map(
          ({ plannedId }) => plannedId,
        ),
        labelIds: [...deletedPlannedLabels, ...deletedRecordLabels].map(
          ({ labelId }) => labelId,
        ),
        budgetIds: [...deletedAmounts, ...deletedBudgetLabels].map(
          ({ budgetId }) => budgetId,
        ),
      }),
      tx,
    )
    await forgetGoneDomains(tx)

    await tx.delete(sessions).where(lt(sessions.expiresAt, new Date()))

    // a deposit links an account to a payment, so it goes once its next payment is `DEPOSIT_RETENTION` late
    // the renewal scheduler deletes a deposit holding a token itself, so one only gets here when its calls to Payrexx kept failing. its token stays in Payrexx, where nothing charges it any more
    const now = Date.now()
    // the next payment is due `recurringInterval` months after `updatedOn` once a payment was credited, and on `updatedOn` before
    // raw SQL, because Drizzle can't add an interval to a date
    await tx.delete(deposits).where(
      lt(
        sql`(${deposits.updatedOn} + make_interval(months => CASE WHEN ${deposits.credited} THEN ${deposits.recurringInterval} ELSE 0 END))::date`,
        DateTime.fromMillis(now - DEPOSIT_RETENTION, {
          zone: 'utc',
        }).toISODate(),
      ),
    )
    // Payrexx tells us nothing when a payment page expires unpaid, so we delete its deposit once the page takes no more payments
    // `updatedOn` only holds the day the page was created. A page created before the day `PAGE_VALIDITY` ago has expired, whatever its hour
    await tx.delete(deposits).where(
      and(
        isNotNull(deposits.gatewayId),
        lt(
          deposits.updatedOn,
          DateTime.fromMillis(now - PAGE_VALIDITY, {
            zone: 'utc',
          }).toISODate()!,
        ),
      ),
    )
    await tx
      .delete(payrexxTransactions)
      .where(
        lt(payrexxTransactions.handledAt, new Date(now - PAYREXX_RETENTION)),
      )
    await tx
      .delete(btcpayInvoices)
      .where(lt(btcpayInvoices.monitoringEnd, new Date(now - BTCPAY_RETENTION)))

    await tx
      .delete(supportProofs)
      .where(lt(supportProofs.createdAt, new Date(now - PROOF_RETENTION)))

    const statsCutoff = new Date(now - STATS_RETENTION)
    await tx.delete(statsRequests).where(lt(statsRequests.hour, statsCutoff))
    await tx.delete(statsActive).where(lt(statsActive.hour, statsCutoff))
    await tx
      .delete(statsFailures)
      .where(
        lt(
          statsFailures.day,
          DateTime.fromJSDate(statsCutoff, { zone: 'utc' }).toISODate()!,
        ),
      )

    return true
  })
}

/**
 * Get the wallets of the accounts, planned payments, labels and budgets given, without repeats
 */
async function walletsOf(
  executor: Executor,
  parents: {
    accountIds: string[]
    plannedIds: string[]
    labelIds: string[]
    budgetIds: string[]
  },
): Promise<string[]> {
  const unique = (ids: string[]) => [...new Set(ids)]
  const rows = await executor
    .select({ walletId: accounts.walletId })
    .from(accounts)
    .where(inArray(accounts.id, unique(parents.accountIds)))
    .union(
      executor
        .select({ walletId: accounts.walletId })
        .from(planned)
        .innerJoin(accounts, eq(accounts.id, planned.accountId))
        .where(inArray(planned.id, unique(parents.plannedIds))),
    )
    .union(
      executor
        .select({ walletId: labels.walletId })
        .from(labels)
        .where(inArray(labels.id, unique(parents.labelIds))),
    )
    .union(
      executor
        .select({ walletId: budgets.walletId })
        .from(budgets)
        .where(inArray(budgets.id, unique(parents.budgetIds))),
    )
  return rows.map(({ walletId }) => walletId)
}

/**
 * Select the ids of the rows of `table` deleted before `cutoff`
 */
function expired(
  executor: Executor,
  table:
    | typeof accounts
    | typeof planned
    | typeof records
    | typeof labels
    | typeof budgets,
  cutoff: Date,
) {
  return executor
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.deleted, true), lt(table.syncedAt, cutoff)))
}
