import { getTableColumns, getTableName } from 'drizzle-orm'
import { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { Executor } from '../db/database'
import {
  Caller,
  InvalidRowError,
  SyncTableConfig,
  SyncTableInput,
  Write,
} from './types'

const registry = new Map<string, SyncTableConfig>()

/**
 * Get the JS property key of `column` in Drizzle's query results. This key can differ from the SQL column name
 */
function keyOf(column: PgColumn): string {
  const entry = Object.entries(getTableColumns(column.table as PgTable)).find(
    ([, c]) => c === column,
  )
  if (!entry) {
    throw new Error(
      `defineSyncTable: ${column.name} column not found on its table`,
    )
  }
  return entry[0]
}

/**
 * Adapt a function protecting one row to `SyncTableInput.protect`, which takes a whole batch
 *
 * For a table whose checks depend on each row, so reading them for the whole batch at once would save nothing
 */
export function eachRow<R>(
  protectRow: (
    domainId: string,
    row: R,
    oldRow: R | undefined,
    caller: Caller,
    executor: Executor,
  ) => Promise<R>,
) {
  return (
    domainId: string,
    writes: Write<R>[],
    caller: Caller,
    executor: Executor,
  ): Promise<R[]> =>
    Promise.all(
      writes.map(({ row, oldRow }) =>
        protectRow(domainId, row, oldRow, caller, executor),
      ),
    )
}

/**
 * Register a table for sync. Call it once per name, at module load, from a file in `sync/tables/`
 *
 * We cache the JS property key of each configured column, so the engine can build row objects without looking names up at runtime
 */
export function defineSyncTable<T extends PgTable>(
  input: SyncTableInput<T>,
): SyncTableConfig<T> {
  if (registry.has(input.name)) {
    throw new Error(`Sync table "${input.name}" is already registered`)
  }

  const config: SyncTableConfig<T> = {
    // default if joinDomain is not provided
    joinDomain: (q) => q,
    ...input,
    // the SQL table name, like the trigger's TG_TABLE_NAME. every registration of one table shares this channel
    channel: `${getTableName(input.table)}_changes`,
    keys: {
      id: keyOf(input.columns.id),
      opTime: keyOf(input.columns.opTime),
      deleted: keyOf(input.columns.deleted),
      syncedAt: keyOf(input.columns.syncedAt),
      domain: keyOf(input.columns.domain),
    },
    dateKeys: Object.entries(getTableColumns(input.table))
      .filter(([, column]) => column.dataType === 'date')
      .map(([key]) => key),
  }

  // `protect` takes rows of type T, so this config can't be assigned to the registry's generic type
  // the cast is safe, because the engine only calls `protect` with rows of this table
  registry.set(input.name, config as unknown as SyncTableConfig)
  return config
}

/**
 * @throws InvalidRowError if no table is registered under `name`. That is the client's mistake
 */
export function getSyncTable(name: string): SyncTableConfig {
  const config = registry.get(name)
  if (!config) {
    throw new InvalidRowError(`Unknown sync table "${name}"`)
  }
  return config
}
