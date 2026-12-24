import { and, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Get every label of a wallet, sorted by name
 */
export default function useWalletLabels(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)
  const { locale } = useI18n()

  const labels = liveIncrementalQuery(
    () =>
      db
        .select()
        .from(schema.labels)
        .where(
          and(eq(schema.labels.walletId, id.value), not(schema.labels.deleted)),
        ),
    schema.labels.id,
  )

  const labelList = computed(() =>
    (labels.rows.value ?? []).toSorted(
      (one, other) =>
        one.name.localeCompare(other.name, locale.value) ||
        one.id.localeCompare(other.id),
    ),
  )

  const labelsById = computed(
    () => new Map(labelList.value.map((label) => [label.id, label])),
  )

  /**
   * Get the labels of each holder, such as a record, by the holder's id. Each list is sorted by name. Deleted labels are left out
   */
  function labelsByHolder<T extends { labelId: string }>(
    links: T[],
    holder: (link: T) => string,
  ): Map<string, schema.Label[]> {
    const linksByLabel = new Map<string, T[]>()
    for (const link of links) {
      const held = linksByLabel.get(link.labelId)
      if (held) {
        held.push(link)
      } else {
        linksByLabel.set(link.labelId, [link])
      }
    }
    const byHolder = new Map<string, schema.Label[]>()
    for (const label of labelList.value) {
      for (const link of linksByLabel.get(label.id) ?? []) {
        const held = byHolder.get(holder(link))
        if (held) {
          held.push(label)
        } else {
          byHolder.set(holder(link), [label])
        }
      }
    }
    return byHolder
  }

  return {
    labels: labelList,
    labelsById,
    labelsByHolder,
    /**
     * The live query behind the labels, for `useFirstSync`
     */
    query: labels,
  }
}
