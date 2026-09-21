import { getTableColumns, getTableName } from 'drizzle-orm'
import { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { InvalidRowError, SyncTableConfig, SyncTableInput } from './types'

const registry = new Map<string, SyncTableConfig>()

/**
 * Resolves a configured column back to the JS property key Drizzle exposes it under in query results, instead of the SQL column name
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
 * Register a table for generic sync, once per name, at module load time, from a file under `sync/tables/`
 *
 * Caches the JS property key behind each configured column, so the engine can merge and build row objects without guessing names at runtime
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
    // the real SQL name, matching what the trigger's TG_TABLE_NAME publishes on, so every registration of a table shares it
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

  // protect's row type is contravariant in T, so a config narrowed to this table's T can't be assigned into a registry typed for every table's T. Safe because the engine only ever calls protect with rows already known to belong to this table
  registry.set(input.name, config as unknown as SyncTableConfig)
  return config
}

/**
 * @throws InvalidRowError if no table is registered under `name`, which only a client sends
 */
export function getSyncTable(name: string): SyncTableConfig {
  const config = registry.get(name)
  if (!config) {
    throw new InvalidRowError(`Unknown sync table "${name}"`)
  }
  return config
}
