import { getTableColumns, getTableName } from 'drizzle-orm'
import { getTableConfig, PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { Executor } from '../db/database'
import {
  Caller,
  InvalidRowError,
  SyncDomainType,
  SyncDomainTypeInput,
  SyncTableConfig,
  SyncTableInput,
  Write,
} from './types'

const registry = new Map<string, SyncTableConfig>()
const domainTypes = new Map<string, SyncDomainType>()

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
 * Register a kind of domain. Call it once per name, at module load, before the tables of that domain type
 */
export function defineSyncDomainType(
  input: SyncDomainTypeInput,
): SyncDomainType {
  if (domainTypes.has(input.name)) {
    throw new Error(`Sync domain type "${input.name}" is already registered`)
  }
  const domainType: SyncDomainType = { ...input, registrations: [] }
  domainTypes.set(input.name, domainType)
  return domainType
}

/**
 * Register a table for sync. Call it once per name, at module load, from a file in `sync/tables/`
 *
 * The order of the calls is the order the stream of the domain type carries the registrations in, so a parent must be registered before its children
 *
 * We cache the JS property key of each configured column, so the engine can build row objects without looking names up at runtime
 */
export function defineSyncTable<T extends PgTable>(
  input: SyncTableInput<T>,
): SyncTableConfig<T> {
  if (registry.has(input.name)) {
    throw new Error(`Sync table "${input.name}" is already registered`)
  }

  // the SQL table name, like the trigger's TG_TABLE_NAME
  const tableName = getTableName(input.table)
  const config: SyncTableConfig<T> = {
    // default if joinDomain is not provided
    joinDomain: (q) => q,
    ...input,
    tableName,
    channel: `${tableName}_changes`,
    parents: getTableConfig(input.table)
      .foreignKeys.map((fk) => fk.reference())
      .filter(({ columns }) => columns.length === 1)
      .map(({ columns, foreignTable }) => ({
        key: keyOf(columns[0]!),
        tableName: getTableName(foreignTable),
      })),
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
  input.domainType.registrations.push(config as unknown as SyncTableConfig)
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

/**
 * @throws InvalidRowError if no domain type is registered under `name`. That is the client's mistake
 */
export function getSyncDomainType(name: string): SyncDomainType {
  const domainType = domainTypes.get(name)
  if (!domainType) {
    throw new InvalidRowError(`Unknown sync domain type "${name}"`)
  }
  return domainType
}

/**
 * @throws InvalidRowError if `domainType` has no registration named `name`. That is the client's mistake
 */
export function getRegistration(
  domainType: SyncDomainType,
  name: string,
): SyncTableConfig {
  const config = domainType.registrations.find((c) => c.name === name)
  if (!config) {
    throw new InvalidRowError(
      `The "${domainType.name}" domain has no sync table "${name}"`,
    )
  }
  return config
}
