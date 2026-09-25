import { InferSelectModel, SQL } from 'drizzle-orm'
import { PgColumn, PgSelect, PgTable } from 'drizzle-orm/pg-core'
// erased at runtime, so the engine still never loads the database module
import type { Executor } from '../db/database'

// untyped because this module is shared across tables of different shapes, real typing lives in each `sync/tables/*.ts` and the Drizzle schema it wraps
export type Row = Record<string, unknown>

/**
 * Payload of a change notification, as published by the `notify_table_change` trigger
 */
export interface Changes {
  ids: string[]
  action: 'INSERT' | 'UPDATE' | 'DELETE'
  timestamp: string
}

export interface InitialSyncFilter {
  /**
   * Rows with syncedAt >= since, for an incremental sync. Unset means every non-deleted row, for a first-ever sync
   */
  since?: Date
}

/**
 * Storage the sync engine needs, kept narrow so a table can be backed by real Postgres or by an in-memory fake in tests
 */
export interface SyncStore {
  /**
   * What the store's queries run on, passed to a table's access checks and `protect` so they read inside the same transaction
   */
  readonly executor: Executor
  /**
   * Run `fn` against a store bound to a new transaction, or a savepoint when this store already runs in one
   */
  transaction<T>(fn: (store: SyncStore) => Promise<T>): Promise<T>
  /**
   * Rows in `domainId` for the initial sync on connect
   */
  selectInitial(domainId: string, filter: InitialSyncFilter): Promise<Row[]>
  /**
   * Rows among `ids` that are in `domainId`, used both for live-push reads and to validate incoming writes
   */
  selectByIdsInDomain(domainId: string, ids: string[]): Promise<Row[]>
  /**
   * Ids among `ids` that exist in a different domain, which must be rejected unless they are in `domainId` too, as a row reached through a many-to-many join can be
   */
  selectIdsOutsideDomain(domainId: string, ids: string[]): Promise<string[]>
  /**
   * Last-write-wins upsert
   *
   * An implementation must keep the existing row, rather than apply the incoming one, whenever the existing opTime is already >= the incoming one. This mirrors the `replace_if_newer` trigger
   */
  upsert(rows: Row[]): Promise<void>
}

/**
 * Change notification the sync engine needs, backed by Postgres LISTEN/NOTIFY in production
 */
export interface SyncEvents {
  /**
   * Start receiving notifications for this table's channel, if not already listening
   */
  ensureListening(): Promise<void>
  /**
   * The handler may be asynchronous. Nothing awaits what it returns: a push that fails ends its own stream
   */
  onChange(handler: (payload: Changes) => void | Promise<void>): void
  offChange(handler: (payload: Changes) => void | Promise<void>): void
}

/**
 * Who opened a stream or made a request
 */
export interface Caller {
  userId: string
  /**
   * A rotation lock names the session holding it, not the user (docs/security-whitepaper.md, Section 8.3)
   */
  sessionId: string
}

/**
 * Thrown by `runSyncStream` when the caller is not authorized for a domain
 *
 * A plain Error rather than an Encore `APIError`, because importing `encore.dev/api` pulls in the native runtime that the engine and its tests deliberately avoid. `sync.controller.ts` translates it
 */
export class SyncPermissionError extends Error {}

/**
 * Thrown by `SyncTableInput.protect` when the row cannot be silently fixed
 */
export class ProtectionError extends Error {}

/**
 * Thrown by `runSyncStream` when an incoming row can't be read, such as one without an id or a date that doesn't parse
 */
export class InvalidRowError extends Error {}

/**
 * Thrown by `runSyncStream` when an incoming row's `opTime` is further ahead of the server's clock than `MAX_CLOCK_SKEW` (docs/security-whitepaper.md, Section 6.2). The client keeps the row and sends it again later, since the cause is usually its own clock running ahead
 */
export class FutureRowError extends Error {}

/**
 * Thrown by `runSyncStream` once the session that opened the stream is deleted or expired, such as by logging out or by a password change ending the user's other sessions (docs/security-whitepaper.md, Section 3)
 */
export class SessionEndedError extends Error {}

/**
 * Thrown when another session holds the wallet's rotation lock (docs/security-whitepaper.md, Section 8.3). The client keeps what was refused and tries again once it holds the new domain key
 */
export class WalletLockedError extends Error {}

/**
 * Thrown when the wallet a stream names doesn't exist, such as one hard deleted while a device was offline. The client treats it like revoked access
 */
export class WalletNotFoundError extends Error {}

/**
 * Why the server ended a stream. `code` takes the values of Encore's `ErrCode`, so the client can handle it like any other API error
 */
export interface SyncError {
  code:
    | 'permission_denied'
    | 'invalid_argument'
    | 'unavailable'
    | 'not_found'
    | 'out_of_range'
    | 'unauthenticated'
    | 'internal'
  message: string
}

/**
 * The columns required for syncing. This interface is used to store PgColumns and strings, therefore it is generic
 */
export interface SyncColumns<T> {
  id: T
  opTime: T
  deleted: T
  /**
   * Set by the database whenever it stores the row, and compared by the incremental sync
   */
  syncedAt: T
  /**
   * Can be a column from any table. If it isn't on the table provided in `SyncTableInput`, you need to define `joinDomain` to make it accessible in a query
   */
  domain: T
}

/**
 * Input to `defineSyncTable`
 */
export interface SyncTableInput<T extends PgTable = PgTable> {
  /**
   * What the client names in its handshake. Unique across registrations, so one table can be registered several times, each with its own domain
   */
  name: string
  table: T
  columns: SyncColumns<PgColumn>
  /**
   * Whether `caller` may read and write rows scoped to `domainId`
   *
   * @throws WalletLockedError or WalletNotFoundError to end the stream with its own code
   */
  canAccess: (
    caller: Caller,
    domainId: string,
    executor: Executor,
  ) => Promise<boolean>
  /**
   * Whether `caller` may write rows scoped to `domainId`, checked on every incoming batch since an access level can change while a stream is open. Mandatory for the same reason as `protect`, so every table has decided explicitly
   *
   * For a table scoped to a user, the domain says nothing about which wallet a row writes to, so `protect` checks that per row instead
   *
   * Called inside the transaction that stores the batch, so the grant it reads can't be dropped before the batch is stored
   *
   * @throws WalletLockedError to end the stream with its own code
   */
  canWrite: (
    caller: Caller,
    domainId: string,
    executor: Executor,
  ) => Promise<boolean>
  /**
   * Adds whatever joins are needed to reach the domain onto a select already scoped to `table`. If no joins are needed, don't provide the function, and the select is used as-is
   */
  joinDomain?: (query: PgSelect) => PgSelect
  /**
   * A condition a row must also meet to be delivered in its domain, such as the joined row reaching the domain not being deleted
   *
   * Applied to reads in the domain only, never to the check for rows in other domains, which must see every domain a row is in
   */
  visible?: SQL
  /**
   * Overwrite columns that shouldn't be modified by the user. This prevents (re)assigning to a domain we don't have permissions for.
   *
   * If oldRow is provided, prefer silently replacing with old valid values. If the row cannot be fixed, throw an error.
   *
   * This method musn't handle write access to a wallet domain, `canWrite` has already granted it. However, a table scoped to a user has to check write access here. It must also assume the "id" column is safe. Giving the function is mandatory so protection is explicit, even if there are no fields to overwrite.
   *
   * @param domainId The domain id bound to the stream, that we verified the user can access
   * @param row The current row to protect
   * @param oldRow In case the row is being modified, this is the previous valid version of the row
   * @param caller Who is writing, for a table scoped to a user that checks write access per row
   * @param executor The transaction the row is stored in
   * @returns A new row that contains valid column values only
   * @throws ProtectionError in case it's a new row and it is attached to invalid ids
   */
  protect: (
    domainId: string,
    row: InferSelectModel<T>,
    oldRow: InferSelectModel<T> | undefined,
    caller: Caller,
    executor: Executor,
  ) => Promise<InferSelectModel<T>>
}

/**
 * A registered sync table, with each configured column resolved to its JS property key at registration time, so the engine never guesses property names at runtime
 */
export interface SyncTableConfig<
  T extends PgTable = PgTable,
> extends SyncTableInput<T> {
  /**
   * Postgres NOTIFY channel this table's triggers publish to, as `${sqlTableName}_changes`
   *
   * Derived from the table's SQL name, so every registration of one table listens on the same channel
   */
  channel: string
  /**
   * Pre-fetched column names to avoid additional runtime processing
   */
  keys: SyncColumns<string>
  /**
   * Keys of the table's timestamp columns, which arrive as strings over JSON and are parsed back into Dates for Drizzle
   */
  dateKeys: string[]
  /**
   * The join step to apply to the base query or a noop
   */
  joinDomain: (query: PgSelect) => PgSelect
}
