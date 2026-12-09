import type { Ref } from 'vue'
import type { SyncTableName } from '~/sync/registry'

/**
 * Returns true while a list may still receive its first rows
 *
 * True until every query answered once, and while a table may still deliver rows this device doesn't have. A table that caught up once on this device stays caught up, across reconnections and restarts
 *
 * @param tables Synced tables the list reads
 * @param queries Live queries filling the list
 */
export default function useFirstSync(
  tables: SyncTableName[],
  ...queries: { rows: Ref<unknown> }[]
) {
  const { $sync } = useNuxtApp()
  const route = useRoute()

  return computed(() => {
    if (queries.some((query) => query.rows.value === undefined)) {
      return true
    }
    const walletId = route.params.walletId
    return $sync.catchingUp(
      tables,
      typeof walletId === 'string' ? [walletId] : [],
    )
  })
}
