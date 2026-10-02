import type { Ref } from 'vue'
import type { SyncTableName } from '~/sync/registry'

/**
 * Whether a list has nothing to show yet, rather than nothing to show
 *
 * True while a query hasn't answered once, and while a table the list reads may still deliver rows this device doesn't have. It never hides data already on screen: the list keeps its rows and shows this alongside them, and a table that has caught up once stays caught up while its stream drops and opens again
 *
 * Without an account nothing syncs, so only the queries decide
 *
 * @param tables The synced tables the list reads, whether the page demands their streams or the engine opens them itself
 * @param queries The live queries filling the list, which answer with `undefined` until their first result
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
