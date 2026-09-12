import { and, eq, getTableColumns, gte, inArray, ne, not } from 'drizzle-orm'
import { db } from '../db/database'
import { buildConflictUpdateColumns } from '../lib/shared'
import { InitialSyncFilter, Row, SyncStore, SyncTableConfig } from './types'

/**
 * Rows per INSERT statement, each of which fires its own `notify_table_change`
 *
 * A NOTIFY payload must stay under 8000 bytes, and each UUID adds 39 bytes to it, so a statement overflows at about 200 rows
 */
const UPSERT_CHUNK_SIZE = 100

/**
 * The real `SyncStore`, backed by Postgres
 *
 * Imported only by `sync.controller.ts`, so that the engine and its tests never reach a live `db` connection
 */
export function createDrizzleSyncStore(config: SyncTableConfig): SyncStore {
  const { table, columns, joinDomain } = config
  const inDomain = (domainId: string) => eq(columns.domain, domainId)
  // selects the registered table's own columns rather than everything, so a `joinDomain` join doesn't nest the result under a table name — the engine reads rows flat
  // built per call because a dynamic query builder carries its own `where`, and two of these run concurrently
  const baseQuery = () =>
    joinDomain(db.select(getTableColumns(table)).from(table).$dynamic())

  return {
    async selectInitial(domainId, filter: InitialSyncFilter) {
      const rows = filter.since
        ? await baseQuery().where(
            and(inDomain(domainId), gte(columns.syncedAt, filter.since)),
          )
        : await baseQuery().where(and(inDomain(domainId), not(columns.deleted)))
      return rows as Row[]
    },

    async selectByIdsInDomain(domainId, ids) {
      if (ids.length === 0) {
        return []
      }
      const rows = await baseQuery().where(
        and(inDomain(domainId), inArray(columns.id, ids)),
      )
      return rows as Row[]
    },

    async selectIdsOutsideDomain(domainId, ids) {
      if (ids.length === 0) {
        return []
      }
      const rows = await joinDomain(
        db.select({ id: columns.id }).from(table).$dynamic(),
      ).where(and(inArray(columns.id, ids), ne(columns.domain, domainId)))
      return (rows as { id: unknown }[]).map((r) => r.id as string)
    },

    async upsert(rows) {
      if (rows.length === 0) {
        return
      }
      // last-write-wins is enforced by the `replace_if_newer` trigger, not by this query
      // one transaction so the batch is still stored as a whole, notifications are delivered on commit
      await db.transaction(async (tx) => {
        for (let i = 0; i < rows.length; i += UPSERT_CHUNK_SIZE) {
          await tx
            .insert(table)
            .values(rows.slice(i, i + UPSERT_CHUNK_SIZE))
            .onConflictDoUpdate({
              target: columns.id,
              set: buildConflictUpdateColumns(table),
            })
        }
      })
    },
  }
}
