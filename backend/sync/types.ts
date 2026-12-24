import { InferSelectModel, SQL } from 'drizzle-orm'
import { PgColumn, PgSelect, PgTable } from 'drizzle-orm/pg-core'
// type-only import, so the engine never loads the database module
import type { Executor } from '../db/database'

/**
 * A row of any sync table. The typed rows are in each `sync/tables/*.ts` file
 */
export type Row = Record<string, unknown>

/**
 * Payload of a change notification sent by the `notify_table_change` trigger
 */
export interface Changes {
  ids: string[]
  action: 'INSERT' | 'UPDATE' | 'DELETE'
  timestamp: string
  /**
   * The stream that wrote the rows, as passed to `SyncStore.upsert`. Null for a write outside a stream
   */
  origin?: string | null
}

/**
 * Postgres NOTIFY channel of the watermarks
 */
export const WATERMARK_CHANNEL = 'sync_watermark'

/**
 * A watermark, as published on `WATERMARK_CHANNEL`
 */
export interface Watermark {
  /**
   * No row stamped before it can still be committed. It is the start of the oldest transaction still running, or the time it was read when none runs
   */
  watermark: Date
  /**
   * The stream that published it, after storing a batch
   */
  origin?: string
}

export interface InitialSyncFilter {
  /**
   * Only select rows with `syncedAt >= since`, for an incremental sync
   *
   * When unset, we select every row that isn't deleted, for a first sync
   */
  since?: Date
  /**
   * Also select every deleted row, whenever it was synced
   */
  withDeleted?: boolean
}

/**
 * Storage used by the sync engine. Tests replace it with an in-memory fake
 *
 * Every read and write takes the registration it applies to, so one store serves every table of a domain
 */
export interface SyncStore {
  /**
   * The connection or transaction the store's queries run on. Access checks and `protect` use it to read inside the same transaction
   */
  readonly executor: Executor
  /**
   * Read the current watermark. Outside any transaction, since Postgres reports the other transactions as they were when ours started
   */
  watermark(): Promise<Date>
  /**
   * Run `fn` against a store bound to a new transaction, or a savepoint when this store already runs in one
   */
  transaction<T>(fn: (store: SyncStore) => Promise<T>): Promise<T>
  /**
   * Run `fn` against a store bound to a read-only `REPEATABLE READ` transaction, so every read sees the same snapshot
   *
   * The initial sync reads every registration of a domain this way, so a parent and its child are read at the same moment
   */
  snapshot<T>(fn: (store: SyncStore) => Promise<T>): Promise<T>
  /**
   * Rows in `domainId` for the initial sync on connect, oldest `syncedAt` first
   */
  selectInitial(
    config: SyncTableConfig,
    domainId: string,
    filter: InitialSyncFilter,
  ): Promise<Row[]>
  /**
   * Rows among `ids` that are in `domainId`. Used for live pushes and to validate incoming writes
   */
  selectByIdsInDomain(
    config: SyncTableConfig,
    domainId: string,
    ids: string[],
  ): Promise<Row[]>
  /**
   * Ids among `ids` that exist in another domain than `domainId`
   *
   * The engine drops these rows, unless they are also in `domainId`. A row reached through a many-to-many join can be in several domains
   */
  selectIdsOutsideDomain(
    config: SyncTableConfig,
    domainId: string,
    ids: string[],
  ): Promise<string[]>
  /**
   * Last-write-wins upsert
   *
   * An implementation must keep the existing row when its opTime is >= the incoming one, like the `replace_if_newer` trigger
   *
   * @param domainId Domain of the stream writing. The `count_storage` trigger adds the bytes stored to its counter
   * @param origin Id of the stream writing. The change notification carries it, so that stream skips its own rows
   */
  upsert(
    config: SyncTableConfig,
    domainId: string,
    rows: Row[],
    origin?: string,
  ): Promise<void>
}

/**
 * Change notifications used by the sync engine. Backed by Postgres LISTEN/NOTIFY in production
 *
 * Every registration of one table shares its `channel`
 */
export interface SyncEvents {
  /**
   * Start receiving notifications on `channel`, if not already listening
   */
  ensureListening(channel: string): Promise<void>
  /**
   * The handler may be async, but we don't await it. A push that fails ends its own stream
   */
  onChange(
    channel: string,
    handler: (payload: Changes) => void | Promise<void>,
  ): void
  offChange(
    channel: string,
    handler: (payload: Changes) => void | Promise<void>,
  ): void
  /**
   * The handler may be async, but we don't await it. A watermark arrives after the change notifications of every transaction committed before it was read
   */
  onWatermark(handler: (watermark: Watermark) => void | Promise<void>): void
  offWatermark(handler: (watermark: Watermark) => void | Promise<void>): void
  /**
   * Read the current watermark and publish it on `WATERMARK_CHANNEL`. Called after a batch is committed
   *
   * @param origin The stream that stored the batch
   */
  publishWatermark(origin: string): Promise<void>
  /**
   * Call `handler` when notifications may have been missed, such as while the connection to Postgres was down
   */
  onLost(handler: () => void): void
  offLost(handler: () => void): void
}

/**
 * Who opened a stream or made a request
 */
export interface Caller {
  userId: string
  /**
   * A rotation lock belongs to a session, not to a user (docs/security-whitepaper.md, Section 8.3)
   *
   * For an API key, the key's id. No rotation lock ever names it, since a key can't take one
   */
  sessionId: string
  /**
   * Set when the caller is an API key, which only reaches the wallets it holds a copy of the domain key of (docs/security-whitepaper.md, Section 8.4)
   */
  apiKeyId?: string
}

/**
 * Thrown by `runSyncStream` when the caller is not authorized for a domain
 *
 * This is a plain Error, because importing `encore.dev/api` loads the native runtime, which the engine and its tests must not load. `sync.controller.ts` converts it to an `APIError`
 */
export class SyncPermissionError extends Error {}

/**
 * Thrown by `SyncTableInput.protect` when the user must not write the row
 */
export class ProtectionError extends Error {}

/**
 * Thrown by `runSyncStream` when an incoming row can't be read, such as one without an id or a date that doesn't parse
 */
export class InvalidRowError extends Error {}

/**
 * Thrown by `runSyncStream` when the `opTime` of an incoming row is more than `MAX_CLOCK_SKEW` ahead of the server's clock (docs/security-whitepaper.md, Section 6.2)
 *
 * The cause is usually the client's clock running ahead. The client keeps the row and sends it again later
 */
export class FutureRowError extends Error {}

/**
 * Ends a stream whose session was deleted or expired
 *
 * For example after logging out, or after a password change ended the user's other sessions
 */
export class SessionEndedError extends Error {}

/**
 * Ends a stream that uploads for an account that hasn't paid, or whose grace period ended (docs/security-whitepaper.md, Section 9)
 */
export class AccountInactiveError extends Error {}

/**
 * Ends every stream of an account that may not download: its grace period ended, and support doesn't let it read. Clients stop reconnecting until the account pays (docs/security-whitepaper.md, Section 9)
 */
export class AccountSuspendedError extends Error {}

/**
 * Ends a stream whose batch took the storage of the domain's owner over their limit. The batch is not stored
 *
 * In a wallet shared with the caller, the owner is someone else
 */
export class StorageFullError extends Error {
  constructor(readonly ownerId: string) {
    super('The storage of the owner of this domain is full')
  }
}

/**
 * How much a user stores on the server, and how much they may, in bytes
 */
export interface StorageUsage {
  used: number
  limit: number
}

/**
 * Refuses a row, or ends a stream, with `error`. A rule outside the engine, such as a domain type's access check, throws a subclass carrying its own code
 */
export class SyncRefusalError extends Error {
  constructor(readonly error: SyncError) {
    super(error.message)
  }
}

/**
 * Refuses a row whose parent was refused earlier in the same batch
 *
 * The client keeps the row and sends it again with the next batch, once its parent was stored, dated again or replaced by our version
 */
export class ParentRefusedError extends Error {}

/**
 * Why the server ended a stream
 *
 * `code` is one of Encore's `ErrCode` values, so the client handles it like any other API error
 */
export interface SyncError {
  code:
    | 'permission_denied'
    | 'invalid_argument'
    | 'unavailable'
    | 'not_found'
    | 'out_of_range'
    | 'aborted'
    | 'unauthenticated'
    | 'failed_precondition'
    | 'resource_exhausted'
    | 'internal'
  message: string
  /**
   * Value the client compares with its own state, such as the lease of the rotation lock behind an `unavailable` refusal, or the owner whose storage is full behind `resource_exhausted`
   */
  detail?: string
}

/**
 * A row we refused, and why
 */
export interface Refusal {
  /**
   * Name of the registration the row was sent under
   */
  table: string
  id: string
  /**
   * A `SyncPermissionError`, `ProtectionError`, `InvalidRowError`, `FutureRowError`, `SyncRefusalError` or `ParentRefusedError`. `toSyncError` gives its code
   */
  error: Error
}

/**
 * Columns every sync table needs. Holds either the Drizzle columns or their property keys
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
   * Can be a column of another table. In that case, `joinDomain` must join that table
   */
  domain: T
}

/**
 * Input to `defineSyncDomainType`
 */
export interface SyncDomainTypeInput {
  /**
   * Name the client sends in its handshake, such as `user` or `wallet`
   */
  name: string
  /**
   * Returns true if `caller` may read and write rows in `domainId`
   *
   * @throws SyncRefusalError to end the stream with its error
   */
  canAccess: (
    caller: Caller,
    domainId: string,
    executor: Executor,
  ) => Promise<boolean>
  /**
   * Returns true if `caller` may write rows in `domainId`
   *
   * We check it on every incoming batch, because an access level can change while a stream is open. It runs inside the transaction that stores the batch, so the grant can't be dropped before the batch is stored. When it returns false, we refuse every row of the batch if `canAccess` still returns true, and end the stream if not
   *
   * For a domain of a user, the domain doesn't tell which wallet a row writes to. Its tables check write access per row in `protect`
   *
   * @throws SyncRefusalError to end the stream with its error
   */
  canWrite: (
    caller: Caller,
    domainId: string,
    executor: Executor,
  ) => Promise<boolean>
  /**
   * Get the user whose storage the rows of `domainId` count against. Undefined when nobody owns the domain yet
   */
  owner: (domainId: string, executor: Executor) => Promise<string | undefined>
  /**
   * Get the rows to refuse for a rule that holds for every table of the domain type, such as a rotation the session lost. Runs in the transaction storing the rows, after `protect`
   *
   * @param rows The rows `protect` kept, as the client sent them. They still carry the fields that aren't columns, such as `rotating`
   */
  refuse?: (
    caller: Caller,
    domainId: string,
    config: SyncTableConfig,
    rows: Row[],
    executor: Executor,
  ) => Promise<Refusal[]>
}

/**
 * A kind of domain, as returned by `defineSyncDomainType`. One stream carries every registration of one domain
 */
export interface SyncDomainType extends SyncDomainTypeInput {
  /**
   * Every registration of this domain type, in the order they were defined
   *
   * We send the initial rows in this order, and the client uploads in it, so a parent always comes before its children
   */
  registrations: SyncTableConfig[]
}

/**
 * Input to `defineSyncTable`
 */
export interface SyncTableInput<T extends PgTable = PgTable> {
  /**
   * Name the client uses for this registration in its handshake and its batches. Unique across registrations
   *
   * One table can be registered several times under different names, each with its own domain
   */
  name: string
  table: T
  columns: SyncColumns<PgColumn>
  /**
   * The kind of domain this registration's rows belong to. Its stream carries this registration
   */
  domainType: SyncDomainType
  /**
   * Add the joins needed to reach the domain column to a select on `table`. Leave it out when the domain column is on `table`
   */
  joinDomain?: (query: PgSelect) => PgSelect
  /**
   * Extra condition a row must meet to be sent in its domain, such as the joined row not being deleted
   *
   * Only applies to reads in the domain. The check for rows in other domains ignores it, because that check must see every domain of a row
   */
  visible?: SQL
  /**
   * Refuse a row the user must not write, such as one moving to a domain the user has no access to
   *
   * Refuse rather than restore the stored values, because the client keeps the row it sent. Only overwrite a column the server owns, such as `rotationLease`
   *
   * The domain type's `canWrite` already checked write access to a wallet domain. A table in the domain of a user checks write access here instead. The id column is always safe. Every table defines this function, even with nothing to check
   *
   * It takes a whole batch, so a table checking foreign keys reads each column's targets in one query. `eachRow` adapts a function protecting one row
   *
   * @param domainId Domain of the stream. We already checked the caller can access it
   * @param writes Each incoming row merged onto its stored version, with that stored version when it exists
   * @param caller Who is writing. A table in the domain of a user uses it to check write access per row
   * @param executor The transaction the rows are stored in
   * @returns The rows to store, in the order of `writes`
   * @throws ProtectionError when the user must not write a row. We refuse that row and store the others. A FutureRowError or SyncRefusalError refuses it too, with its own code
   */
  protect: (
    domainId: string,
    writes: Write<InferSelectModel<T>>[],
    caller: Caller,
    executor: Executor,
  ) => Promise<InferSelectModel<T>[]>
}

/**
 * An incoming row, merged onto its stored version, and that stored version when it exists
 */
export interface Write<R> {
  row: R
  oldRow: R | undefined
}

/**
 * A registered sync table, as returned by `defineSyncTable`
 */
export interface SyncTableConfig<
  T extends PgTable = PgTable,
> extends SyncTableInput<T> {
  /**
   * SQL name of `table`. Several registrations can share it
   */
  tableName: string
  /**
   * Postgres NOTIFY channel of this table, named `${tableName}_changes`. Every registration of one table shares it
   */
  channel: string
  /**
   * Property key of each single-column foreign key, with the SQL name of the table it references
   *
   * We refuse a row as `aborted` when its parent was refused earlier in the same batch. Storing the row would break its foreign key
   */
  parents: { key: string; tableName: string }[]
  /**
   * JS property key of each sync column
   */
  keys: SyncColumns<string>
  /**
   * Property keys of the timestamp columns. JSON sends them as strings, and we parse them back into Dates for Drizzle
   */
  dateKeys: string[]
  /**
   * Add the joins that reach the domain column. Does nothing when the domain column is on the table
   */
  joinDomain: (query: PgSelect) => PgSelect
}
