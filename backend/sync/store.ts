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
import {
  InitialSyncFilter,
  Row,
  SyncDomainType,
  SyncStore,
  SyncTableConfig,
} from './types'

/**
 * How many rows we insert per statement. Each statement sends its own NOTIFY
 */
const UPSERT_CHUNK_SIZE = 100 // a NOTIFY payload must stay under 8000 bytes, and each id adds 39 bytes, so a statement overflows at about 200 rows

/**
 * Select the rows of a sync table, with the joins that reach its domain column
 *
 * We select only the table's columns, so a `joinDomain` join doesn't nest the rows under the table name. We build a new query per call, because a dynamic query keeps its `where` and two queries can run at once
 */
function rowsOf(config: SyncTableConfig, executor: Executor) {
  return config.joinDomain(
    executor
      .select(getTableColumns(config.table))
      .from(config.table)
      .$dynamic(),
  )
}

/**
 * The watermark: the start of the oldest transaction still running in this database, or the start of this statement when none runs
 *
 * A row's `syncedAt` is stamped by `clock_timestamp()` inside its transaction, so a row still to commit is stamped after this. Other roles' sessions show no `xact_start`, which is why the app's role must be the only one writing synced tables. Only client backends count, so autovacuum doesn't hold it back
 */
export const WATERMARK = sql`(
  SELECT least(statement_timestamp(), min(xact_start))
  FROM pg_stat_activity
  WHERE datname = current_database() AND backend_type = 'client backend'
)`

const inDomain = (config: SyncTableConfig, domainId: string) =>
  and(eq(config.columns.domain, domainId), config.visible)

/**
 * The `SyncStore` backed by Postgres
 *
 * The engine never imports this module, so the engine's tests never reach a live database
 *
 * @param executor A transaction, for an endpoint storing synced rows along with other writes
 */
export function createDrizzleSyncStore(executor: Executor = db): SyncStore {
  return {
    executor,

    async watermark() {
      // rounded down to the millisecond, so it never passes a row stamped in the same millisecond
      const { rows } = await db.execute<{ ms: string }>(
        sql`SELECT floor(extract(epoch FROM ${WATERMARK}) * 1000) AS ms`,
      )
      return new Date(Number(rows[0]!.ms))
    },

    transaction(fn) {
      return executor.transaction((tx) => fn(createDrizzleSyncStore(tx)))
    },

    snapshot(fn) {
      return executor.transaction((tx) => fn(createDrizzleSyncStore(tx)), {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      })
    },

    async selectInitial(config, domainId, filter: InitialSyncFilter) {
      const { columns } = config
      const deleted = filter.withDeleted ? columns.deleted : undefined
      const since = filter.since
        ? or(gte(columns.syncedAt, filter.since), deleted)
        : filter.withDeleted
          ? undefined
          : not(columns.deleted)
      const rows = await rowsOf(config, executor)
        .where(and(inDomain(config, domainId), since))
        .orderBy(columns.syncedAt, columns.id)
      return rows as Row[]
    },

    async selectByIdsInDomain(config, domainId, ids) {
      if (ids.length === 0) {
        return []
      }
      const rows = await rowsOf(config, executor).where(
        and(inDomain(config, domainId), inArray(config.columns.id, ids)),
      )
      return rows as Row[]
    },

    async selectIdsOutsideDomain(config, domainId, ids) {
      if (ids.length === 0) {
        return []
      }
      const { table, columns } = config
      const rows = await config
        .joinDomain(executor.select({ id: columns.id }).from(table).$dynamic())
        .where(and(inArray(columns.id, ids), ne(columns.domain, domainId)))
      return (rows as { id: unknown }[]).map((r) => r.id as string)
    },

    async upsert(config, domainId, rows, origin) {
      if (rows.length === 0) {
        return
      }
      const { table, columns } = config
      // the `replace_if_newer` trigger enforces last-write-wins, not this query
      // one transaction stores these rows as a whole, so a refused row rolls back every chunk. Postgres sends the notifications on commit
      await executor.transaction(async (tx) => {
        // `notify_table_change` reads the origin into the notification, and `count_storage` counts the bytes stored for the domain. Local to the transaction
        await tx.execute(
          sql`SELECT set_config('nt1.origin', ${origin ?? ''}, true), set_config('nt1.domain', ${domainId}, true)`,
        )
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

/**
 * Get the bytes the rows of `domainId` take, measured like the `count_storage` trigger measures them
 */
export async function measureDomain(
  domainType: SyncDomainType,
  domainId: string,
  executor: Executor,
): Promise<number> {
  let bytes = 0
  for (const config of domainType.registrations) {
    const [measured] = await config
      .joinDomain(
        executor
          .select({
            bytes:
              sql`coalesce(sum(pg_column_size(${config.table}.*)), 0)`.mapWith(
                Number,
              ),
          })
          .from(config.table)
          .$dynamic(),
      )
      .where(inDomain(config, domainId))
    bytes += (measured as { bytes: number } | undefined)?.bytes ?? 0
  }
  return bytes
}
