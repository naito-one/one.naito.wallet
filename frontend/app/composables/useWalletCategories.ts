import { and, asc, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Get every category of a wallet
 *
 * The page has to declare the `categories` stream in its route meta
 */
export default function useWalletCategories(
  walletId: MaybeRefOrGetter<string>,
) {
  const id = () => toValue(walletId)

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

  const categoryList = computed(() => categories.rows.value ?? [])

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
