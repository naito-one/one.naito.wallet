import { and, asc, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Every label of a wallet
 *
 * The caller's page has to declare the `labels` stream in its route meta
 */
export default function useWalletLabels(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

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

  const labelList = computed(() => labels.rows.value ?? [])

  const labelsById = computed(
    () => new Map(labelList.value.map((label) => [label.id, label])),
  )

  return {
    labels: labelList,
    labelsById,
    /**
     * The live query behind the labels, for the caller to pass to `useFirstSync`
     */
    query: labels,
  }
}
