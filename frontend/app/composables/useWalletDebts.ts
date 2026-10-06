import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { Money } from '~/lib/money'

/**
 * A debt and what it still holds, which is the sum of its records and is never stored (docs/architecture.md)
 *
 * A positive balance means we borrowed the money, a negative one that we lent it
 */
export type DebtWithBalance = schema.Debt & {
  balance: Money
  /**
   * The currency of the accounts the debt's records are on, null while it has no record
   *
   * TODO: a debt whose records are on accounts of several currencies is summed as one number, which is wrong. It needs either one currency per debt or a conversion rate
   */
  currency: string | null
  /**
   * When the debt last moved, which is the datetime of its most recent record, null while it has no record
   */
  updatedAt: Date | null
}

/**
 * Every debt of a wallet with its live balance
 *
 * The caller's page has to declare the `debts`, `accounts` and `records` streams in its route meta
 */
export default function useWalletDebts(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

  // unlike an account's balance, a record dated in the future counts: what a debt holds is everything booked on it, whenever it falls due
  const debts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.debts),
          balance: sql<Money>`coalesce(sum(${schema.records.value}) filter (where not ${schema.records.deleted}), 0)`,
          currency: sql<string | null>`min(${schema.accounts.currency})`,
          updatedAt: sql<Date | null>`max(${schema.records.datetime}) filter (where not ${schema.records.deleted})`,
        })
        .from(schema.debts)
        .leftJoin(schema.records, eq(schema.records.debtId, schema.debts.id))
        .leftJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(and(eq(schema.debts.walletId, id()), not(schema.debts.deleted)))
        .groupBy(schema.debts.id)
        .orderBy(asc(schema.debts.created)),
    schema.debts.id,
  )

  const debtList = computed<DebtWithBalance[]>(() => debts.rows.value ?? [])

  return {
    debts: debtList,
    /**
     * The live query behind the debts, for the caller to pass to `useFirstSync`
     */
    query: debts,
  }
}
