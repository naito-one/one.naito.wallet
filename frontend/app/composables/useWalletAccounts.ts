import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { balanceAsOf, type AccountWithBalance } from '~/lib/accounts'

/**
 * Get every account of a wallet with its live balance
 *
 * The page has to declare the `accounts` and `records` streams in its route meta
 */
export default function useWalletAccounts(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)

  const accounts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.accounts),
          // leave out future records, so the balance is today's
          balance: balanceAsOf(sql`now()`),
        })
        .from(schema.accounts)
        .leftJoin(
          schema.records,
          eq(schema.records.accountId, schema.accounts.id),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
          ),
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
     * The live query behind the accounts, for `useFirstSync`
     */
    query: accounts,
  }
}
