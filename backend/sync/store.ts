import { and, eq, getTableColumns, gte, inArray, ne, not } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { buildConflictUpdateColumns } from '../lib/shared'
import { InitialSyncFilter, Row, SyncStore, SyncTableConfig } from './types'

/**
 * How many rows we insert per statement. Each statement sends its own NOTIFY
 */
const UPSERT_CHUNK_SIZE = 100 // a NOTIFY payload must stay under 8000 bytes, and each id adds 39 bytes, so a statement overflows at about 200 rows

/**
 * The `SyncStore` backed by Postgres
 *
 * The engine never imports this module, so the engine's tests never reach a live database
 *
 * @param executor A transaction, for an endpoint storing synced rows along with other writes
 */
export function createDrizzleSyncStore(
  config: SyncTableConfig,
  executor: Executor = db,
): SyncStore {
  const { table, columns, joinDomain, visible } = config
  const inDomain = (domainId: string) =>
    and(eq(columns.domain, domainId), visible)
  // select only this table's columns, so a `joinDomain` join doesn't nest the rows under the table name
  // build a new query per call, because a dynamic query keeps its `where` and two queries can run at once
  const baseQuery = () =>
    joinDomain(executor.select(getTableColumns(table)).from(table).$dynamic())

  return {
    executor,

    transaction(fn) {
      return executor.transaction((tx) =>
        fn(createDrizzleSyncStore(config, tx)),
      )
    },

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
        executor.select({ id: columns.id }).from(table).$dynamic(),
      ).where(and(inArray(columns.id, ids), ne(columns.domain, domainId)))
      return (rows as { id: unknown }[]).map((r) => r.id as string)
    },

    async upsert(rows) {
      if (rows.length === 0) {
        return
      }
      // the `replace_if_newer` trigger enforces last-write-wins, not this query
      // one transaction stores the batch as a whole. Postgres sends the notifications on commit
      await executor.transaction(async (tx) => {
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
