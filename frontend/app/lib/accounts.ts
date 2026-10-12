import { and, desc, eq, inArray, lte, not, sql, type SQL } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { ADJUSTMENTS, findKeyedCategory } from './categories'
import {
  addMoney,
  isZeroMoney,
  subtractMoney,
  ZERO_MONEY,
  type Money,
} from './money'
import { insertRecord } from './records'

/**
 * An account and what it holds right now, which is the sum of its records and is never stored
 */
export type AccountWithBalance = schema.Account & { balance: Money }

/**
 * A balance the user states, which the account is made to hold at `datetime`
 */
export interface BalanceInput {
  value: Money
  datetime: Date
}

/**
 * The currencies an account can be held in. Nothing in the schema enforces it, so a row synced from elsewhere may name another one
 */
export const CURRENCIES = ['CHF', 'EUR', 'GBP', 'USD'] as const

/**
 * The currency a wallet and its accounts start on, before the user picks one
 */
export const DEFAULT_CURRENCY = CURRENCIES[0]

/**
 * The colour a new account is given before the user picks one, which is also what an imported account with no colour of its own takes
 */
export const DEFAULT_ACCOUNT_COLOR = '#bf1e4e'

export interface AccountInput {
  name: string
  color: string
  currency: string
}

function balanceWhere(bound: SQL): SQL<Money> {
  return sql<Money>`coalesce(sum(${schema.records.value}) filter (where not ${schema.records.deleted} and ${bound}), 0)::numeric(19, 4)`
}

/**
 * What an account holds at `at`, as a column of a query over `records`, counting a record dated exactly then
 *
 * The cast keeps the shape the column has even when no record matches, where `coalesce` would otherwise answer the bare `0` literal
 *
 * @param at The moment to sum up to, as SQL, so a caller can pass `now()` as well as a date of its own
 */
export function balanceAsOf(at: SQL): SQL<Money> {
  return balanceWhere(sql`${schema.records.datetime} <= ${at}`)
}

/**
 * What an account held just before `at`, as a column of a query over `records`, leaving out a record dated exactly then
 *
 * This is the balance a period starts on: a period runs from its first instant up to but not including the next one's, so whoever reads a period's records and this column together counts a record dated on the boundary once
 *
 * @param at The moment to sum up to but not including, as SQL
 */
export function balanceBefore(at: SQL): SQL<Money> {
  return balanceWhere(sql`${schema.records.datetime} < ${at}`)
}

/**
 * What one account holds at `at`, which is the sum of its live records dated then or earlier
 */
export async function accountBalanceAt(
  tx: LocalTx,
  accountId: string,
  at: Date,
): Promise<Money> {
  const [row] = await tx
    .select({ balance: balanceAsOf(sql`${at}`) })
    .from(schema.records)
    .where(eq(schema.records.accountId, accountId))
  return row?.balance ?? ZERO_MONEY
}

/**
 * Make the account hold `target` at `at`, by booking the difference as an adjustment
 *
 * The newest live record dated at or before `at` is raised by the difference when it is already an adjustment, so stating a balance twice corrects one record instead of stacking two. Any other record there means a new adjustment, since raising an older one would move every balance between it and `at`
 *
 * Nothing is written when the account already holds `target`, so stating what the user is already shown is not a change every device has to sync
 */
export async function writeAccountBalance(
  tx: LocalTx,
  accountId: string,
  target: Money,
  at: Date,
): Promise<void> {
  const [account] = await tx
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.id, accountId))
  if (!account) {
    throw new Error(
      `No account ${accountId} in this device's copy of the wallet`,
    )
  }
  if (account.deleted) {
    throw new Error(`Account ${accountId} is deleted`)
  }

  const delta = subtractMoney(target, await accountBalanceAt(tx, accountId, at))
  if (isZeroMoney(delta)) {
    return
  }

  const [newest] = await tx
    .select({
      id: schema.records.id,
      value: schema.records.value,
      key: schema.categories.key,
    })
    .from(schema.records)
    .leftJoin(
      schema.categories,
      // a deleted category counts as one the wallet no longer has, the way `findKeyedCategory` reads it on the path below
      and(
        eq(schema.categories.id, schema.records.categoryId),
        not(schema.categories.deleted),
      ),
    )
    .where(
      and(
        eq(schema.records.accountId, accountId),
        not(schema.records.deleted),
        lte(schema.records.datetime, at),
      ),
    )
    // two records can share a datetime, and the record list leaves their order to the database, so this tie-break is only here to make every device pick the same one
    .orderBy(
      desc(schema.records.datetime),
      desc(schema.records.created),
      desc(schema.records.id),
    )
    .limit(1)

  if (newest?.key === ADJUSTMENTS) {
    await tx
      .update(schema.records)
      .set({ value: addMoney(newest.value, delta) })
      .where(eq(schema.records.id, newest.id))
    return
  }

  const adjustments = await findKeyedCategory(tx, account.walletId, ADJUSTMENTS)
  if (!adjustments) {
    throw new Error(
      `Wallet ${account.walletId} has no "${ADJUSTMENTS}" category to book the adjustment under`,
    )
  }
  await insertRecord(tx, {
    accountId,
    categoryId: adjustments,
    labelIds: [],
    value: delta,
    payee: null,
    description: null,
    datetime: at,
  })
}

/**
 * Store an account, with its opening balance as a record under the wallet's `adjustments` category
 *
 * There is no opening balance column: setting one and correcting drift against a real statement are the same thing, an ordinary record
 *
 * @returns The new account's id
 */
export async function createAccount(
  walletId: string,
  input: AccountInput,
  openingBalance: BalanceInput | null,
) {
  const accountId = crypto.randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(schema.accounts).values({
      id: accountId,
      walletId,
      name: input.name,
      color: input.color,
      currency: input.currency,
      created: new Date(),
    })
    if (openingBalance) {
      await writeAccountBalance(
        tx,
        accountId,
        openingBalance.value,
        openingBalance.datetime,
      )
    }
  })
  return accountId
}

/**
 * Overwrite an account's own values inside a transaction the caller owns, and state what it holds at a moment when the user filled that in
 */
export async function writeAccount(
  tx: LocalTx,
  id: string,
  input: AccountInput,
  balance: BalanceInput | null,
): Promise<void> {
  await tx
    .update(schema.accounts)
    .set({ name: input.name, color: input.color, currency: input.currency })
    .where(eq(schema.accounts.id, id))
  if (balance) {
    await writeAccountBalance(tx, id, balance.value, balance.datetime)
  }
}

/**
 * Overwrite an account's own values, and state what it holds at a moment when the user filled that in
 *
 * Both land in one transaction, so a balance the user stated is never booked against a name they did not get
 */
export async function updateAccount(
  id: string,
  input: AccountInput,
  balance: BalanceInput | null,
) {
  await db.transaction((tx) => writeAccount(tx, id, input, balance))
}

/**
 * Soft delete an account and everything booked on it, so every device learns it is gone
 *
 * Records go with it because a record whose account is gone has no balance to belong to and nothing to name its currency, and their labels and planned payments follow for the same reason
 */
export async function deleteAccount(id: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, id))

    const recordIds = (
      await tx
        .select({ id: schema.records.id })
        .from(schema.records)
        .where(eq(schema.records.accountId, id))
    ).map((row) => row.id)
    if (recordIds.length > 0) {
      await tx
        .update(schema.records)
        .set({ deleted: true })
        .where(inArray(schema.records.id, recordIds))
      await tx
        .update(schema.recordLabels)
        .set({ deleted: true })
        .where(inArray(schema.recordLabels.recordId, recordIds))
    }

    const plannedIds = (
      await tx
        .select({ id: schema.planned.id })
        .from(schema.planned)
        .where(eq(schema.planned.accountId, id))
    ).map((row) => row.id)
    if (plannedIds.length > 0) {
      await tx
        .update(schema.planned)
        .set({ deleted: true })
        .where(inArray(schema.planned.id, plannedIds))
      await tx
        .update(schema.plannedLabels)
        .set({ deleted: true })
        .where(inArray(schema.plannedLabels.plannedId, plannedIds))
      await tx
        .update(schema.plannedEntries)
        .set({ deleted: true })
        .where(inArray(schema.plannedEntries.plannedId, plannedIds))
    }
  })
}
