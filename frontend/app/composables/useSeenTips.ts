import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Get the tips the user closed, and `TIPS_OFF` while tips are off
 */
export default function useSeenTips() {
  const query = liveIncrementalQuery(
    () =>
      db
        .select({ id: schema.seenTips.id, tip: schema.seenTips.tip })
        .from(schema.seenTips)
        .where(not(schema.seenTips.deleted)),
    schema.seenTips.id,
  )
  return {
    seen: computed(() => new Set(query.rows.value?.map((row) => row.tip))),
    /**
     * The live query behind the tips, for `useFirstSync`
     */
    query,
  }
}
