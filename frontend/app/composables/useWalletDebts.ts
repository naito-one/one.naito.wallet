import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { Money } from '~/lib/money'

/**
 * Debt with its balance, computed from its records
 *
 * A positive balance means we borrowed the money, a negative one that we lent it
 */
export type DebtWithBalance = schema.Debt & {
  balance: Money
  /**
   * Currency of the accounts of the debt's records. Null if it has no records
   */
  // TODO: records in several currencies are summed as one number. we need one currency per debt or a conversion rate
  currency: string | null
  /**
   * Datetime of the debt's most recent record. Null if it has no records
   */
  updatedAt: Date | null
}

/**
 * Get every debt of a wallet with its live balance
 */
export default function useWalletDebts(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)

  // unlike account balances, future records count
  // a record counts unless it or its account is deleted
  const counted = sql`not ${schema.records.deleted} and not ${schema.accounts.deleted}`
  const debts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.debts),
          balance: sql<Money>`coalesce(sum(${schema.records.value}) filter (where ${counted}), 0)`,
          currency: sql<
            string | null
          >`min(${schema.accounts.currency}) filter (where ${counted})`,
          updatedAt: sql<Date | null>`max(${schema.records.datetime}) filter (where ${counted})`,
        })
        .from(schema.debts)
        .leftJoin(schema.records, eq(schema.records.debtId, schema.debts.id))
        .leftJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(
          and(eq(schema.debts.walletId, id.value), not(schema.debts.deleted)),
        )
        .groupBy(schema.debts.id)
        .orderBy(asc(schema.debts.created)),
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
