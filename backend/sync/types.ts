import { PgColumn, PgTable } from "drizzle-orm/pg-core";

// A synced row is untyped here: this module is shared infrastructure across
// tables with different shapes. Real typing lives at the edges — in each
// table's `sync/tables/*.ts` file and in the Drizzle schema it wraps.
export type Row = Record<string, unknown>;

/** Payload of a change notification, as published by the `notify_table_change` trigger (see db/migrations). */
export interface Changes {
  ids: string[];
  action: "INSERT" | "UPDATE" | "DELETE";
  timestamp: string;
}

export interface InitialSyncFilter {
  /** If set, only rows with opTime >= since (an incremental sync). If unset, all non-deleted rows (a first-ever sync). */
  since?: Date;
}

/**
 * Storage operations the sync engine needs. Kept narrow so a table can be
 * backed by real Postgres (`sync/store.ts`) or an in-memory fake in tests
 * (`sync/engine.test.ts`).
 */
export interface SyncStore {
  /** Rows in `domainId` for the initial sync on connect (see `InitialSyncFilter`). */
  selectInitial(domainId: string, filter: InitialSyncFilter): Promise<Row[]>;
  /** Rows among `ids` that are in `domainId` — used both for live-push reads and to validate incoming writes. */
  selectByIdsInDomain(domainId: string, ids: string[]): Promise<Row[]>;
  /** Ids, among `ids`, that exist but belong to a *different* domain than `domainId` — these must be rejected. */
  selectIdsOutsideDomain(domainId: string, ids: string[]): Promise<string[]>;
  /**
   * Last-write-wins upsert. Implementations must silently keep the existing row
   * (not apply the incoming one) whenever an existing row's opTime is already >=
   * the incoming row's — mirroring the `replace_if_newer` trigger that enforces
   * this for the real Postgres-backed implementation (`sync/store.ts`).
   */
  upsert(rows: Row[]): Promise<void>;
}

/**
 * Change-notification operations the sync engine needs. Backed by Postgres
 * LISTEN/NOTIFY in production (`sync/events.ts`); tests trigger `onChange`
 * handlers directly, no database involved.
 */
export interface SyncEvents {
  /** Start receiving notifications for this table's channel, if not already. */
  ensureListening(): Promise<void>;
  onChange(handler: (payload: Changes) => void): void;
  offChange(handler: (payload: Changes) => void): void;
}

/**
 * Thrown by `runSyncStream` when the caller isn't authorized for a domain. A
 * plain Error, not an Encore `APIError`: importing `encore.dev/api` requires
 * the native Encore runtime, which the engine (and its tests) shouldn't need.
 * `sync.controller.ts` translates this to a real `APIError.permissionDenied`.
 */
export class SyncPermissionError extends Error {}

/**
 * The columns every synced table must expose. `domain` is the column that scopes
 * both permission checks and change-notification subscriptions — for a table that
 * *is* the domain (e.g. a wallet), pass its own `id` column; for a table that
 * *belongs to* a domain (e.g. an account within a wallet), pass the foreign key.
 */
export interface SyncColumns {
  id: PgColumn;
  opTime: PgColumn;
  deleted: PgColumn;
  domain: PgColumn;
}

/**
 * Input to `defineSyncTable`. `name` is what clients send in the handshake to select
 * this table — it does not need to match the SQL table name.
 */
export interface SyncTableInput<T extends PgTable = PgTable> {
  name: string;
  table: T;
  columns: SyncColumns;
  /** Whether `userId` may read/write rows scoped to `domainId`. */
  canAccess: (userId: string, domainId: string) => Promise<boolean>;
}

/**
 * A registered sync table, with the JS property key for each configured column
 * resolved once at registration time (see `defineSyncTable`), so the engine never
 * needs to introspect row objects by guessing property names.
 */
export interface SyncTableConfig<T extends PgTable = PgTable>
  extends SyncTableInput<T> {
  /** Postgres NOTIFY channel this table's triggers publish to: `${sqlTableName}_changes`, derived from `table`'s actual SQL name — not from `name`, which may differ from it. */
  channel: string;
  keys: {
    id: string;
    opTime: string;
    deleted: string;
    domain: string;
  };
}
