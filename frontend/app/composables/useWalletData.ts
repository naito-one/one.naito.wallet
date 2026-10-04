import { and, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Everything of a wallet that naming a record needs: its accounts with their balances, its categories, its labels, and which labels each record carries
 *
 * The caller's page has to declare the `accounts`, `categories`, `labels` and `record_labels` streams in its route meta
 */
export default function useWalletData(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

  const {
    accounts: accountList,
    accountsById,
    query: accounts,
  } = useWalletAccounts(walletId)

  const {
    categories: categoryList,
    categoriesById,
    query: categories,
  } = useWalletCategories(walletId)

  const {
    labels: labelList,
    labelsById,
    query: labels,
  } = useWalletLabels(walletId)

  // TODO: this holds every label attachment of the wallet at once, which is fine for a few thousand records and will not be for more. scope it to the records on screen once the record list paginates
  const recordLabels = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.recordLabels))
        .from(schema.recordLabels)
        .innerJoin(
          schema.records,
          eq(schema.records.id, schema.recordLabels.recordId),
        )
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id()),
            not(schema.recordLabels.deleted),
          ),
        ),
    schema.recordLabels.id,
  )

  /**
   * The labels of each record, by record id. A label that was deleted since is not in it, so nothing has to filter dangling references
   */
  const labelsByRecord = computed(() => {
    const byRecord = new Map<string, schema.Label[]>()
    for (const link of recordLabels.rows.value ?? []) {
      const label = labelsById.value.get(link.labelId)
      if (!label) {
        continue
      }
      const held = byRecord.get(link.recordId)
      if (held) {
        held.push(label)
      } else {
        byRecord.set(link.recordId, [label])
      }
    }
    return byRecord
  })

  return {
    accounts: accountList,
    accountsById,
    categories: categoryList,
    categoriesById,
    labels: labelList,
    labelsById,
    labelsByRecord,
    /**
     * The live queries behind the data, for the caller to pass to `useFirstSync`
     */
    queries: { accounts, categories, labels, recordLabels },
  }
}
