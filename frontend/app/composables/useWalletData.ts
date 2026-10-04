import { and, asc, eq, getTableColumns, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { Money } from '~/lib/money'

/**
 * An account and what it holds right now, which is the sum of its records and is never stored (docs/architecture.md)
 */
export type AccountWithBalance = schema.Account & { balance: Money }

/**
 * Everything of a wallet that naming a record needs: its accounts with their balances, its categories, its labels, and which labels each record carries
 *
 * The caller's page has to declare the `accounts`, `categories`, `labels` and `record_labels` streams in its route meta
 */
export default function useWalletData(walletId: MaybeRefOrGetter<string>) {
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

  const categories = liveIncrementalQuery(
    () =>
      db
        .select()
        .from(schema.categories)
        .where(
          and(
            eq(schema.categories.walletId, id()),
            not(schema.categories.deleted),
          ),
        )
        .orderBy(asc(schema.categories.name)),
    schema.categories.id,
  )

  const labels = liveIncrementalQuery(
    () =>
      db
        .select()
        .from(schema.labels)
        .where(
          and(eq(schema.labels.walletId, id()), not(schema.labels.deleted)),
        )
        .orderBy(asc(schema.labels.name)),
    schema.labels.id,
  )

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

  const accountList = computed<AccountWithBalance[]>(
    () => accounts.rows.value ?? [],
  )
  const categoryList = computed(() => categories.rows.value ?? [])
  const labelList = computed(() => labels.rows.value ?? [])

  const categoriesById = computed(
    () =>
      new Map(categoryList.value.map((category) => [category.id, category])),
  )
  const labelsById = computed(
    () => new Map(labelList.value.map((label) => [label.id, label])),
  )
  const accountsById = computed(
    () => new Map(accountList.value.map((account) => [account.id, account])),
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
