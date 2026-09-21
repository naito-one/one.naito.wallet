import type { Executor } from '../db/database'
import { isRefusedValue } from '../lib/postgres'
import {
  Caller,
  Changes,
  FutureRowError,
  InvalidRowError,
  ProtectionError,
  Row,
  SessionEndedError,
  SyncError,
  SyncEvents,
  SyncPermissionError,
  SyncStore,
  SyncTableConfig,
  WalletLockedError,
  WalletNotFoundError,
} from './types'

export interface SyncHandshake {
  /**
   * Which registered table to sync. Registered names are defined in the database schema
   */
  table: string
  /**
   * The domain to scope this stream to
   */
  domainId: string
  /**
   * The latest `syncedAt` the client has received on this stream. Unset on a first-ever connection
   */
  lastOnline?: Date
}

/**
 * How far before `lastOnline` an incremental sync starts, in ms
 *
 * `syncedAt` is stamped when a row is written but only visible once its transaction commits, and the live listener only starts after the initial sync, so a row committed around a disconnection could otherwise be missed by both. Rows sent twice are harmless
 */
export const LAST_ONLINE_MARGIN = 60 * 1000

/**
 * How far ahead of the server's clock an incoming `opTime` may be, in ms (docs/security-whitepaper.md, Section 6.2)
 */
export const MAX_CLOCK_SKEW = 5 * 60 * 1000

export interface SyncInMessage {
  /**
   * Chosen by the client for a bulk upload, and echoed back in `SyncOutMessage.ack` once this batch is stored. Without it, no acknowledgement is sent
   */
  batch?: string
  rows: Row[]
}

export interface SyncOutMessage {
  rows: Row[]
  /**
   * Set on the reply to the handshake, which is sent even when empty so the client knows its initial sync is complete for this table. This allows safely opening streams in the correct order to not break foreign key constraints on new data
   */
  initial?: boolean
  /**
   * The `batch` of an incoming message whose rows have all been stored, or dropped for belonging to another domain
   */
  ack?: string
  /**
   * Set on the last message before the server closes the stream, which it does on any error
   */
  error?: SyncError
}

/**
 * Minimal shape needed from a stream
 *
 * Encore's `StreamInOut` satisfies this structurally, so tests can pass a plain fake instead
 */
export interface SyncStream {
  send(msg: SyncOutMessage): Promise<void>
  close(): void
  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage>
}

/**
 * Injected rather than imported, so this module pulls in neither `db` nor the Encore runtime
 */
export interface SyncDeps {
  store: SyncStore
  events: SyncEvents
  /**
   * Whether the session that opened the stream still exists and hasn't expired, read through `executor`
   */
  sessionActive: (executor: Executor) => Promise<boolean>
}

/**
 * JSON carries dates as strings, and Drizzle only accepts Dates
 *
 * @throws InvalidRowError when a value doesn't parse
 */
function parseDates(row: Row, dateKeys: string[]): Row {
  const parsed = { ...row }
  for (const key of dateKeys) {
    const value = parsed[key]
    if (value === undefined || value === null || value instanceof Date) {
      continue
    }
    const date = new Date(value as string)
    if (isNaN(date.valueOf())) {
      throw new InvalidRowError(`"${key}" is not a valid date`)
    }
    parsed[key] = date
  }
  return parsed
}

/**
 * What the client is told when an error ends its stream. Anything unexpected is reported as `internal` without its message, which may carry database details
 */
export function toSyncError(err: unknown): SyncError {
  if (err instanceof SyncPermissionError || err instanceof ProtectionError) {
    return { code: 'permission_denied', message: err.message }
  }
  if (err instanceof InvalidRowError) {
    return { code: 'invalid_argument', message: err.message }
  }
  if (err instanceof WalletLockedError) {
    return { code: 'unavailable', message: err.message }
  }
  if (err instanceof WalletNotFoundError) {
    return { code: 'not_found', message: err.message }
  }
  if (err instanceof FutureRowError) {
    return { code: 'out_of_range', message: err.message }
  }
  if (err instanceof SessionEndedError) {
    return { code: 'unauthenticated', message: err.message }
  }
  return { code: 'internal', message: 'Internal error' }
}

/**
 * Turn incoming rows into what may be stored: write access checked, dates parsed, rows of another domain dropped, each row merged onto its stored version and protected
 */
async function prepareWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  incoming: Row[],
  store: SyncStore,
): Promise<Row[]> {
  const { keys } = config
  if (!(await config.canWrite(caller, domainId, store.executor))) {
    throw new SyncPermissionError(
      `You can only read this "${config.name}" domain`,
    )
  }

  const rows = incoming.map((r) => parseDates(r, config.dateKeys))
  const latest = Date.now() + MAX_CLOCK_SKEW
  const ids = rows.map((r) => {
    const id = r[keys.id]
    // an id Postgres can't parse is refused by the query, as `invalid_argument` too
    if (typeof id !== 'string' || id === '') {
      throw new InvalidRowError(`A row has no "${keys.id}"`)
    }
    const opTime = r[keys.opTime]
    if (!(opTime instanceof Date)) {
      throw new InvalidRowError(`Row ${id} has no "${keys.opTime}"`)
    }
    if (opTime.valueOf() > latest) {
      throw new FutureRowError(
        `Row ${id} is dated too far ahead of the server's clock`,
      )
    }
    // "f" is truthy to a check made here and false to Postgres
    if (r[keys.deleted] !== undefined && typeof r[keys.deleted] !== 'boolean') {
      throw new InvalidRowError(
        `Row ${id} has a "${keys.deleted}" that isn't a boolean`,
      )
    }
    return id
  })
  if (ids.length === 0) {
    return []
  }

  const [validExisting, invalidIds] = await Promise.all([
    store.selectByIdsInDomain(domainId, ids),
    store.selectIdsOutsideDomain(domainId, ids),
  ])

  const byId = new Map(
    validExisting.map((row) => [row[keys.id] as string, row]),
  )
  const invalidIdSet = new Set(invalidIds)

  // merge onto the existing row so the store receives a complete one to upsert
  return Promise.all(
    rows
      // a row reached through a many-to-many join, like a wallet held by several users, is in several domains at once, so it is outside only when none of them is this one
      .filter(
        (r) =>
          !invalidIdSet.has(r[keys.id] as string) ||
          byId.has(r[keys.id] as string),
      )
      .map((r) => {
        const existing = byId.get(r[keys.id] as string)
        const merged: Row = existing ? { ...existing, ...r } : { ...r }
        return config.protect(
          domainId,
          merged,
          existing,
          caller,
          store.executor,
        )
      }),
  )
}

/**
 * Store an incoming batch the way a stream accepts it, in one transaction: write access checked, dates parsed, rows of another domain dropped, each row merged onto its stored version and protected
 *
 * Shared with endpoints that write synced rows outside a stream, so they accept exactly what a stream would
 *
 * @param sessionActive For a stream, whether its session is still active, checked in the same transaction so a session ended meanwhile can't have a batch stored after it. If not given, the caller must ensure the session is active in the store's transaction
 * @throws SessionEndedError when `sessionActive` fails
 * @returns The rows stored, or ignored by last-write-wins
 * @throws SyncPermissionError when `caller` may only read `domainId`
 * @throws ProtectionError when a row can't be fixed
 * @throws InvalidRowError when a row can't be read
 * @throws WalletLockedError when another session is rotating a wallet a row writes to
 */
export function acceptWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  incoming: Row[],
  store: SyncStore,
  sessionActive?: SyncDeps['sessionActive'],
): Promise<Row[]> {
  return store
    .transaction(async (tx) => {
      if (sessionActive && !(await sessionActive(tx.executor))) {
        throw new SessionEndedError('This session has ended')
      }
      const rows = await prepareWrites(config, caller, domainId, incoming, tx)
      await tx.upsert(rows)
      return rows
    })
    .catch((err) => {
      if (isRefusedValue(err)) {
        throw new InvalidRowError('A row breaks a constraint of its table', {
          cause: err,
        })
      }
      throw err
    })
}

/**
 * Run the sync protocol for one client connection against one registered table
 *
 * On connect, sends every row changed since `lastOnline`, or every non-deleted row on a first-ever connect
 *
 * Then pushes live changes as they happen, the client's own writes included, and accepts incoming writes, rejecting any row that belongs to another domain and acknowledging each identified batch once it is stored
 *
 * Any error ends the stream, a failed live push included: the client is sent the reason and the stream is closed. Encore does neither when a stream handler throws, which would leave the client waiting on a reply that never comes
 */
export async function runSyncStream(
  config: SyncTableConfig,
  caller: Caller,
  handshake: SyncHandshake,
  stream: SyncStream,
  deps: SyncDeps,
) {
  const { store, events } = deps

  const acknowledge = async (batch?: string) => {
    if (batch !== undefined) {
      await stream.send({ rows: [], ack: batch })
    }
  }

  // the first error to end the stream. a failed push is never retried, the client gets the change in its incremental sync on reconnect
  let failure: unknown
  const fail = async (err: unknown) => {
    if (failure) {
      return
    }
    failure = err
    try {
      await stream.send({ rows: [], error: toSyncError(err) })
    } catch {
      // the client is already gone, nobody left to tell
    }
    stream.close()
  }

  const listener = async (payload: Changes) => {
    try {
      const rows = await store.selectByIdsInDomain(
        handshake.domainId,
        payload.ids,
      )
      if (rows.length === 0) {
        return
      }
      // the auth data is read once, at the handshake, so a session ended while the stream is open is only caught here, and in `acceptWrites` for a batch
      if (!(await deps.sessionActive(store.executor))) {
        throw new SessionEndedError('This session has ended')
      }
      // access checked at the handshake can be dropped while the stream is open, and a rotation can start
      if (
        !(await config.canAccess(caller, handshake.domainId, store.executor))
      ) {
        throw new SyncPermissionError(
          `You no longer have access to this "${config.name}" domain`,
        )
      }
      await stream.send({ rows })
    } catch (err) {
      await fail(err)
    }
  }

  try {
    if (!(await config.canAccess(caller, handshake.domainId, store.executor))) {
      throw new SyncPermissionError(
        `You do not have permission to access this "${config.name}" domain`,
      )
    }

    const initialRows = await store.selectInitial(
      handshake.domainId,
      handshake.lastOnline
        ? {
            since: new Date(
              handshake.lastOnline.valueOf() - LAST_ONLINE_MARGIN,
            ),
          }
        : {},
    )

    // always send even if there are no rows, with initial flag so the client knows the initial sync is done
    // this is used to sync by level and avoid breaking foreign keys
    await stream.send({ rows: initialRows, initial: true })

    await events.ensureListening()
    events.onChange(listener)

    for await (const incoming of stream) {
      await acceptWrites(
        config,
        caller,
        handshake.domainId,
        incoming.rows,
        store,
        deps.sessionActive,
      )
      await acknowledge(incoming.batch)
    }
  } catch (err) {
    await fail(err)
  } finally {
    events.offChange(listener)
  }

  if (failure) {
    throw failure
  }
}
