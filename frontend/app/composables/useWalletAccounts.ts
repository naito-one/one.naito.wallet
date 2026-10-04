import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { AccountWithBalance } from '~/lib/accounts'
import type { Money } from '~/lib/money'

/**
 * Every account of a wallet with its live balance
 *
 * The caller's page has to declare the `accounts` and `records` streams in its route meta
 */
export default function useWalletAccounts(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

  const accounts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.accounts),
          // records dated in the future are left out, so the balance is what the account holds today
          balance: sql<Money>`coalesce(sum(${schema.records.value}) filter (where not ${schema.records.deleted} and ${schema.records.datetime} <= now()), 0)`,
        })
        .from(schema.accounts)
        .leftJoin(
          schema.records,
          eq(schema.records.accountId, schema.accounts.id),
        )
        .where(
          and(eq(schema.accounts.walletId, id()), not(schema.accounts.deleted)),
        )
        .groupBy(schema.accounts.id)
        .orderBy(asc(schema.accounts.name)),
    schema.accounts.id,
  )

  const accountList = computed<AccountWithBalance[]>(
    () => accounts.rows.value ?? [],
  )

  const accountsById = computed(
    () => new Map(accountList.value.map((account) => [account.id, account])),
  )

  return {
    accounts: accountList,
    accountsById,
    /**
     * The live query behind the accounts, for the caller to pass to `useFirstSync`
     */
    query: accounts,
  }
}
