import { and, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { balanceAsOf, type AccountWithBalance } from '~/lib/accounts'

/**
 * Get every account of a wallet with its live balance, sorted by name
 */
export default function useWalletAccounts(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)
  const { locale } = useI18n()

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
        .groupBy(schema.accounts.id),
    schema.accounts.id,
  )

  const accountList = computed<AccountWithBalance[]>(() =>
    (accounts.rows.value ?? []).toSorted(
      (one, other) =>
        one.name.localeCompare(other.name, locale.value) ||
        one.id.localeCompare(other.id),
    ),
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
