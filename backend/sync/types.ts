import { PgColumn, PgTable } from "drizzle-orm/pg-core";

// untyped because this module is shared across tables of different shapes, real typing lives in each `sync/tables/*.ts` and the Drizzle schema it wraps
export type Row = Record<string, unknown>;

/**
 * Payload of a change notification, as published by the `notify_table_change` trigger
 */
export interface Changes {
  ids: string[];
  action: "INSERT" | "UPDATE" | "DELETE";
  timestamp: string;
}

export interface InitialSyncFilter {
  /**
   * Rows with opTime >= since, for an incremental sync. Unset means every non-deleted row, for a first-ever sync
   */
  since?: Date;
}

/**
 * Storage the sync engine needs, kept narrow so a table can be backed by real Postgres or by an in-memory fake in tests
 */
export interface SyncStore {
  /**
   * Rows in `domainId` for the initial sync on connect
   */
  selectInitial(domainId: string, filter: InitialSyncFilter): Promise<Row[]>;
  /**
   * Rows among `ids` that are in `domainId`, used both for live-push reads and to validate incoming writes
   */
  selectByIdsInDomain(domainId: string, ids: string[]): Promise<Row[]>;
  /**
   * Ids among `ids` that exist but belong to a different domain, which must be rejected
   */
  selectIdsOutsideDomain(domainId: string, ids: string[]): Promise<string[]>;
  /**
   * Last-write-wins upsert
   *
   * An implementation must keep the existing row, rather than apply the incoming one, whenever the existing opTime is already >= the incoming one. This mirrors the `replace_if_newer` trigger
   */
  upsert(rows: Row[]): Promise<void>;
}

/**
 * Change notification the sync engine needs, backed by Postgres LISTEN/NOTIFY in production
 */
export interface SyncEvents {
  /**
   * Start receiving notifications for this table's channel, if not already listening
   */
  ensureListening(): Promise<void>;
  onChange(handler: (payload: Changes) => void): void;
  offChange(handler: (payload: Changes) => void): void;
}

/**
 * Thrown by `runSyncStream` when the caller is not authorized for a domain
 *
 * A plain Error rather than an Encore `APIError`, because importing `encore.dev/api` pulls in the native runtime that the engine and its tests deliberately avoid. `sync.controller.ts` translates it
 */
export class SyncPermissionError extends Error {}

/**
 * The columns every synced table must expose
 *
 * `domain` scopes both permission checks and change-notification subscriptions. For a table that is itself the domain, pass its own `id`, and for one belonging to a domain, pass the foreign key
 *
 * TODO: a single column only reaches a domain one hop away, which excludes `record` and everything below it. See docs/decisions.md
 */
export interface SyncColumns {
  id: PgColumn;
  opTime: PgColumn;
  deleted: PgColumn;
  domain: PgColumn;
}

/**
 * Input to `defineSyncTable`
 *
 * `name` is what clients send in the handshake to select this table, and does not need to match the SQL table name
 */
export interface SyncTableInput<T extends PgTable = PgTable> {
  name: string;
  table: T;
  columns: SyncColumns;
  /**
   * Whether `userId` may read and write rows scoped to `domainId`
   */
  canAccess: (userId: string, domainId: string) => Promise<boolean>;
}

/**
 * A registered sync table, with each configured column resolved to its JS property key at registration time, so the engine never guesses property names at runtime
 */
export interface SyncTableConfig<T extends PgTable = PgTable>
  extends SyncTableInput<T> {
  /**
   * Postgres NOTIFY channel this table's triggers publish to, as `${sqlTableName}_changes`
   *
   * Derived from the table's real SQL name rather than from `name`, which is allowed to differ from it
   */
  channel: string;
  keys: {
    id: string;
    opTime: string;
    deleted: string;
    domain: string;
  };
}
