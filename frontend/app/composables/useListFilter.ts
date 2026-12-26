import {
  listFilterQuery,
  parseListFilter,
  type FilterKind,
  type RecordFilter,
} from '~/lib/recordFilter'

/**
 * Get the kind, search, category and label filters of a list without a span, held in the route's query
 *
 * @param kinds Kinds the page has a tab for
 */
export default function useListFilter(kinds: readonly FilterKind[]) {
  const route = useRoute()
  const router = useRouter()

  const filter = computed(() => parseListFilter(route.query, kinds))

  /**
   * Change some of the filters. Replaces the history entry, so each change doesn't add one
   */
  function setFilter(patch: Partial<RecordFilter>) {
    router.replace({
      query: listFilterQuery(route.query, { ...filter.value, ...patch }),
    })
  }

  return { filter, setFilter }
}
