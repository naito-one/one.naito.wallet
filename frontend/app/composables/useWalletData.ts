import { and, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Get the accounts, categories and labels of a wallet, and the labels of each record
 *
 * The page has to declare the `accounts`, `categories`, `labels` and `record_labels` streams in its route meta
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

  // TODO: only query the labels of the records on screen once the record list paginates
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
   * Labels of each record, by record id. Deleted labels are left out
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
     * The live queries behind the data, for `useFirstSync`
     */
    queries: { accounts, categories, labels, recordLabels },
  }
}
