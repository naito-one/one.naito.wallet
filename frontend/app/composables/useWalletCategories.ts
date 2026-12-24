import { and, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { defaultNames, shownCategoryName } from '~/lib/categories'
import { fromBase64, toBase64 } from '~/utils'

/**
 * Get every category of a wallet, sorted by name
 *
 * A category that still has its default name is named in the user's language
 */
export default function useWalletCategories(
  walletId: MaybeRefOrGetter<string>,
) {
  const id = toRef(walletId)
  const { t, locale } = useI18n()

  const categories = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.categories),
          walletIdKey: schema.wallets.idKey,
        })
        .from(schema.categories)
        .innerJoin(
          schema.wallets,
          eq(schema.wallets.id, schema.categories.walletId),
        )
        .where(
          and(
            eq(schema.categories.walletId, id.value),
            not(schema.categories.deleted),
          ),
        ),
    schema.categories.id,
  )

  // kept as text, so a new result for the same wallet compares equal and we don't derive the names again
  const idKey = computed(() => {
    const key = categories.rows.value?.[0]?.walletIdKey
    return key ? toBase64(key) : null
  })

  // derived once per wallet, because it hashes every default category's path
  const defaults = computed(() =>
    idKey.value ? defaultNames(fromBase64(idKey.value)) : new Map(),
  )

  const categoryList = computed<schema.Category[]>(() =>
    (categories.rows.value ?? [])
      .map(({ walletIdKey: _, ...category }) => ({
        ...category,
        name: shownCategoryName(category, defaults.value, t),
      }))
      .sort(
        (a, b) =>
          a.name.localeCompare(b.name, locale.value) ||
          a.id.localeCompare(b.id),
      ),
  )

  const categoriesById = computed(
    () =>
      new Map(categoryList.value.map((category) => [category.id, category])),
  )

  return {
    categories: categoryList,
    categoriesById,
    /**
     * The live query behind the categories, for `useFirstSync`
     */
    query: categories,
  }
}
