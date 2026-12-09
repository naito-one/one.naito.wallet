import type { Ref } from 'vue'
import type { SyncTableName } from '~/sync/registry'

/**
 * Returns true while a list may still receive its first rows
 *
 * True until every query answered once, and while a table this device never caught up on may still deliver rows. Once the list stopped loading for a wallet, it stays loaded, even while the engine starts again after an unlock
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
  const walletIds = computed(() => {
    const walletId = route.params.walletId
    return typeof walletId === 'string' ? [walletId] : []
  })

  /**
   * Wallet whose list stopped loading. An empty string for a list outside a wallet
   */
  const loadedFor = ref<string>()

  const loading = computed(() => {
    if (queries.some((query) => query.rows.value === undefined)) {
      return true
    }
    if (loadedFor.value === (walletIds.value[0] ?? '')) {
      return false
    }
    return $sync.catchingUp(tables, walletIds.value)
  })
  watch(
    loading,
    (value) => {
      if (!value) {
        loadedFor.value = walletIds.value[0] ?? ''
      }
    },
    { immediate: true },
  )
  return loading
}
