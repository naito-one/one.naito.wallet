import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { inMainCurrency } from '~/lib/accounts'
import { moneyToNumber, type Money } from '~/lib/money'

/**
 * Debt with its balance, computed from its records
 *
 * A positive balance means we borrowed the money, a negative one that we lent it
 */
export type DebtWithBalance = schema.Debt & {
  /**
   * In `currency`
   */
  balance: Money
  /**
   * Currency of the accounts of the debt's records when they share one. Otherwise the wallet's main currency, with every record converted to it
   */
  currency: string
  /**
   * Decimals of `currency`
   */
  decimals: number
  /**
   * Datetime of the debt's most recent record. Null if it has no records
   */
  updatedAt: Date | null
}

/**
 * Returns true if the debt is closed, or settled with a zero balance
 */
export function isDebtClosed(debt: DebtWithBalance) {
  return debt.closed || moneyToNumber(debt.balance) === 0
}

/**
 * Get every debt of a wallet with its live balance
 */
export default function useWalletDebts(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)

  // unlike account balances, future records count
  // a record counts unless it or its account is deleted
  const counted = sql`not ${schema.records.deleted} and not ${schema.accounts.deleted}`
  const mixed = sql`count(distinct ${schema.accounts.currency}) filter (where ${counted}) > 1`
  const debts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.debts),
          balance: sql<Money>`case when ${mixed}
            then coalesce(sum(${inMainCurrency(schema.records.value)}) filter (where ${counted}), 0)
            else coalesce(sum(${schema.records.value}) filter (where ${counted}), 0) end`.as(
            'balance',
          ),
          currency: sql<string>`case when ${mixed}
            then min(${schema.wallets.currency})
            else coalesce(min(${schema.accounts.currency}) filter (where ${counted}), min(${schema.wallets.currency})) end`.as(
            'currency',
          ),
          decimals: sql<number>`case when ${mixed}
            then min(${schema.wallets.decimals})
            else coalesce(max(${schema.accounts.decimals}) filter (where ${counted}), min(${schema.wallets.decimals})) end`.as(
            'decimals',
          ),
          updatedAt: sql<Date | null>`max(${schema.records.datetime}) filter (where ${counted})`,
        })
        .from(schema.debts)
        .innerJoin(schema.wallets, eq(schema.wallets.id, schema.debts.walletId))
        .leftJoin(schema.records, eq(schema.records.debtId, schema.debts.id))
        .leftJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(
          and(eq(schema.debts.walletId, id.value), not(schema.debts.deleted)),
        )
        .groupBy(schema.debts.id)
        .orderBy(asc(schema.debts.created), asc(schema.debts.id)),
    schema.debts.id,
  )

  const debtList = computed<DebtWithBalance[]>(() => debts.rows.value ?? [])

  return {
    debts: debtList,
    /**
     * The live query behind the debts, for `useFirstSync`
     */
    query: debts,
  }
}
