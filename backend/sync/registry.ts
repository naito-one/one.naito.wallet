import { getTableColumns, getTableName } from "drizzle-orm";
import { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { SyncTableConfig, SyncTableInput } from "./types";

const registry = new Map<string, SyncTableConfig>();

function keyOf<T extends PgTable>(
  table: T,
  column: PgColumn,
  tableName: string,
  fieldLabel: string,
): string {
  const entry = Object.entries(getTableColumns(table)).find(
    ([, c]) => c === column,
  );
  if (!entry) {
    throw new Error(
      `defineSyncTable("${tableName}"): ${fieldLabel} column not found on table`,
    );
  }
  return entry[0];
}

/**
 * Register a table for generic sync. Call this once per table, at module load
 * time, from a file under `sync/tables/`. Registration resolves and caches the
 * JS property key backing each configured column so the engine can merge/build
 * row objects without runtime name-guessing.
 */
export function defineSyncTable<T extends PgTable>(
  input: SyncTableInput<T>,
): SyncTableConfig<T> {
  if (registry.has(input.name)) {
    throw new Error(`Sync table "${input.name}" is already registered`);
  }

  const config: SyncTableConfig<T> = {
    ...input,
    // Derived from the table's actual SQL name, matching what the
    // `notify_table_change` trigger's TG_TABLE_NAME publishes on — not from
    // `input.name`, which is allowed to differ from the SQL table name.
    channel: `${getTableName(input.table)}_changes`,
    keys: {
      id: keyOf(input.table, input.columns.id, input.name, "id"),
      opTime: keyOf(input.table, input.columns.opTime, input.name, "opTime"),
      deleted: keyOf(input.table, input.columns.deleted, input.name, "deleted"),
      domain: keyOf(input.table, input.columns.domain, input.name, "domain"),
    },
  };

  registry.set(input.name, config as SyncTableConfig);
  return config;
}

export function getSyncTable(name: string): SyncTableConfig {
  const config = registry.get(name);
  if (!config) {
    throw new Error(`Unknown sync table "${name}"`);
  }
  return config;
}
