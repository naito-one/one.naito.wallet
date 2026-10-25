import {
  and,
  eq,
  getTableColumns,
  gte,
  inArray,
  ne,
  not,
  or,
  sql,
} from 'drizzle-orm'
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
      const deleted = filter.withDeleted ? columns.deleted : undefined
      const since = filter.since
        ? or(gte(columns.syncedAt, filter.since), deleted)
        : filter.withDeleted
          ? undefined
          : not(columns.deleted)
      const rows = await baseQuery().where(and(inDomain(domainId), since))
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

    async upsert(rows, origin) {
      if (rows.length === 0) {
        return undefined
      }
      // the `replace_if_newer` trigger enforces last-write-wins, not this query
      // one transaction stores these rows as a whole, so a refused row rolls back every chunk. Postgres sends the notifications on commit
      return executor.transaction(async (tx) => {
        // `notify_table_change` reads it into the notification. Local to the transaction
        await tx.execute(
          sql`SELECT set_config('nt1.origin', ${origin ?? ''}, true)`,
        )
        let newest: Date | undefined
        for (let i = 0; i < rows.length; i += UPSERT_CHUNK_SIZE) {
          // a row last-write-wins kept isn't returned
          const stored = await tx
            .insert(table)
            .values(rows.slice(i, i + UPSERT_CHUNK_SIZE))
            .onConflictDoUpdate({
              target: columns.id,
              set: buildConflictUpdateColumns(table),
            })
            .returning({ syncedAt: columns.syncedAt })
          for (const { syncedAt } of stored as { syncedAt: Date }[]) {
            if (!newest || syncedAt > newest) {
              newest = syncedAt
            }
          }
        }
        return newest
      })
    },
  }
}
