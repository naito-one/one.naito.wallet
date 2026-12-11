import {
  and,
  desc,
  eq,
  inArray,
  lte,
  ne,
  not,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { ADJUSTMENTS, findKeyedCategory } from './categories'
import {
  addMoney,
  isZeroMoney,
  MONEY_TYPE,
  subtractMoney,
  ZERO_MONEY,
  type Money,
} from './money'
import { toRate } from './rates'
import { insertRecord } from './records'

/**
 * Account with its current balance. The balance is the sum of its records, never stored
 */
export type AccountWithBalance = schema.Account & { balance: Money }

/**
 * Balance the user enters for an account at `datetime`
 */
export interface BalanceInput {
  value: Money
  datetime: Date
}

export interface AccountInput {
  name: string
  color: string
  currency: string
  /**
   * Value of one unit of `currency` in the wallet's main currency. Shared by every account of the currency, see `shareCurrency`
   */
  rate: number
  /**
   * Decimals shown for amounts in `currency`. Shared by every account of the currency, see `shareCurrency`
   */
  decimals: number
}

/**
 * Give every account of `currency` in the wallet the rate `rate`, in the wallet's main currency, and the decimals `decimals`
 *
 * For the main currency, the wallet gets the decimals too. Shared, so a currency converts and shows the same whichever account it is on. Concurrent edits on two devices can still leave two values, until the next edit of either
 */
async function shareCurrency(
  tx: LocalTx,
  walletId: string,
  {
    currency,
    rate,
    decimals,
  }: Pick<AccountInput, 'currency' | 'rate' | 'decimals'>,
) {
  const [wallet] = await tx
    .select({
      currency: schema.wallets.currency,
      rate: schema.wallets.rate,
      decimals: schema.wallets.decimals,
    })
    .from(schema.wallets)
    .where(eq(schema.wallets.id, walletId))
  if (!wallet) {
    throw new Error(`No wallet ${walletId} to value ${currency} against`)
  }
  if (wallet.currency === currency && wallet.decimals !== decimals) {
    await tx
      .update(schema.wallets)
      .set({ decimals })
      .where(eq(schema.wallets.id, walletId))
  }
  const shared = toRate(rate * Number(wallet.rate))
  await tx
    .update(schema.accounts)
    .set({ rate: shared, decimals })
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        eq(schema.accounts.currency, currency),
        not(schema.accounts.deleted),
        // skip accounts already holding these values, because a synced write wins over a concurrent edit of that account
        // the form shows a rate with 12 significant digits, so a rate it writes back differs by float noise
        or(
          sql`abs(${schema.accounts.rate} / ${shared}::numeric - 1) > 1e-9`,
          ne(schema.accounts.decimals, decimals),
        ),
      ),
    )
}

/**
 * Rename a currency on every account of the wallet in it, and on the wallet if it is its main currency
 *
 * Accounts this device doesn't hold yet keep the old name. Deleted accounts keep it too
 */
export async function renameCurrency(
  tx: LocalTx,
  walletId: string,
  from: string,
  to: string,
) {
  await tx
    .update(schema.wallets)
    .set({ currency: to })
    .where(
      and(eq(schema.wallets.id, walletId), eq(schema.wallets.currency, from)),
    )
  await tx
    .update(schema.accounts)
    .set({ currency: to })
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        eq(schema.accounts.currency, from),
        not(schema.accounts.deleted),
      ),
    )
}

/**
 * Convert an amount of an account to the wallet's main currency, as a column of a query joining `accounts` and `wallets`. See `rateInMain`
 */
export function inMainCurrency(value: SQL | AnyColumn): SQL<Money> {
  return sql<Money>`(case when ${schema.accounts.currency} = ${schema.wallets.currency} then ${value} else ${value} * ${schema.accounts.rate} / ${schema.wallets.rate} end)::${sql.raw(MONEY_TYPE)}`
}

function balanceWhere(bound: SQL): SQL<Money> {
  return sql<Money>`coalesce(sum(${schema.records.value}) filter (where not ${schema.records.deleted} and ${bound}), 0)::${sql.raw(MONEY_TYPE)}`
}

/**
 * Get the balance of an account at `at` included, as a column of a query over `records`
 *
 * @param at SQL, so a caller can pass `now()`
 */
export function balanceAsOf(at: SQL): SQL<Money> {
  return balanceWhere(sql`${schema.records.datetime} <= ${at}`)
}

/**
 * Get the balance of an account just before `at`, as a column of a query over `records`
 *
 * This is the opening balance of a period starting at `at`, so a record at `at` is counted once
 */
export function balanceBefore(at: SQL): SQL<Money> {
  return balanceWhere(sql`${schema.records.datetime} < ${at}`)
}

/**
 * Get the balance of an account at `at` included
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
 * Set the balance of an account at `at` to `target`, by booking the difference as an adjustment
 *
 * If the newest record at or before `at` is an adjustment, we update it instead of adding another. Writes nothing if the balance is already `target`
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
      // ignore a deleted category, like `findKeyedCategory` below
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
    // tie-break on records with the same datetime, so every device picks the same record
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
 * Store an account inside the caller's transaction, with its opening balance as a record in the `adjustments` category
 *
 * There is no opening balance column. It is an ordinary record, like a later correction
 *
 * @returns The new account's id
 */
export async function createAccount(
  tx: LocalTx,
  walletId: string,
  input: AccountInput,
  openingBalance: BalanceInput | null,
) {
  const accountId = crypto.randomUUID()
  await tx.insert(schema.accounts).values({
    id: accountId,
    walletId,
    name: input.name,
    color: input.color,
    currency: input.currency,
    created: new Date(),
  })
  await shareCurrency(tx, walletId, input)
  if (openingBalance) {
    await writeAccountBalance(
      tx,
      accountId,
      openingBalance.value,
      openingBalance.datetime,
    )
  }
  return accountId
}

/**
 * Update an account inside the caller's transaction, and its balance if the user entered one
 */
export async function writeAccount(
  tx: LocalTx,
  id: string,
  input: AccountInput,
  balance: BalanceInput | null,
): Promise<void> {
  const [account] = await tx
    .update(schema.accounts)
    .set({ name: input.name, color: input.color, currency: input.currency })
    .where(eq(schema.accounts.id, id))
    .returning({ walletId: schema.accounts.walletId })
  if (!account) {
    throw new Error(`No account ${id} in this device's copy of the wallet`)
  }
  await shareCurrency(tx, account.walletId, input)
  if (balance) {
    await writeAccountBalance(tx, id, balance.value, balance.datetime)
  }
}

/**
 * Get the rate and decimals the accounts of each currency share in a wallet, by currency
 */
export async function sharedCurrencies(
  walletId: string,
): Promise<Map<string, { rate: string; decimals: number }>> {
  const rows = await db
    .selectDistinctOn([schema.accounts.currency], {
      currency: schema.accounts.currency,
      rate: schema.accounts.rate,
      decimals: schema.accounts.decimals,
    })
    .from(schema.accounts)
    .where(
      and(eq(schema.accounts.walletId, walletId), not(schema.accounts.deleted)),
    )
  return new Map(rows.map(({ currency, ...shared }) => [currency, shared]))
}

/**
 * Soft delete an account with its records, their labels and its planned payments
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
