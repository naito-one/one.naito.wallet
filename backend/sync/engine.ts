import type { Executor } from '../db/database'
import { isRefusedValue } from '../lib/postgres'
import { MAX_CLOCK_SKEW } from '../lib/shared'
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
   * Name of the registered sync table
   */
  table: string
  /**
   * The domain to scope this stream to
   */
  domainId: string
  /**
   * The latest `syncedAt` the client received on this stream. Unset on the first connection
   */
  lastOnline?: Date
  /**
   * Also send every deleted row, whenever it was synced. A client resyncing a domain asks for them, because it may hold rows a first sync would leave out
   */
  withDeleted?: boolean
}

/**
 * How far before `lastOnline` an incremental sync starts, in ms
 */
// a row gets its `syncedAt` when written, but is only visible once its transaction commits
// a row committed after the client's last row can still carry an older `syncedAt`, so it would fall before `lastOnline`
// sending a row twice is harmless
export const LAST_ONLINE_MARGIN = 60 * 1000

export interface SyncInMessage {
  /**
   * Id chosen by the client. We send it back in `SyncOutMessage.ack` once the batch is stored. Without it, we send no acknowledgement
   */
  batch?: string
  rows: Row[]
  /**
   * Wallets whose rows in this batch are sealed under the new key of a rotation the client runs (docs/security-whitepaper.md, Section 8.3)
   *
   * We refuse the batch unless the session still holds the rotation lock of each wallet. Once another session took the rotation over, nobody else will ever hold that key
   */
  rotating?: string[]
}

export interface SyncOutMessage {
  rows: Row[]
  /**
   * Set on the reply to the handshake. We send that reply even when empty, so the client knows the initial sync of this table is done
   *
   * Live changes are only sent after it
   */
  initial?: boolean
  /**
   * The `batch` of an incoming message whose rows have all been stored, or dropped for belonging to another domain
   */
  ack?: string
  /**
   * When the newest row of the batch was stored. Sent with `ack`. The client moves its cursor to it, because we never push its own writes back to it
   *
   * Unset when last-write-wins kept every stored row
   */
  syncedAt?: Date
  /**
   * Set on the last message before the server closes the stream, which it does on any error
   */
  error?: SyncError
}

/**
 * The parts of a stream the engine uses. Encore's `StreamInOut` matches it, and tests pass a fake
 */
export interface SyncStream {
  send(msg: SyncOutMessage): Promise<void>
  close(): void
  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage>
}

/**
 * Dependencies of the engine. We pass them in, so this module loads neither `db` nor the Encore runtime
 */
export interface SyncDeps {
  store: SyncStore
  events: SyncEvents
  /**
   * Returns true if the session that opened the stream still exists and hasn't expired. Reads through `executor`
   */
  sessionActive: (executor: Executor) => Promise<boolean>
  /**
   * Returns true if the session that opened the stream holds the rotation lock of every wallet of `walletIds`. Reads through `executor`
   */
  holdsRotations: (walletIds: string[], executor: Executor) => Promise<boolean>
}

/**
 * Parse the date columns of `row`. JSON carries dates as strings, but Drizzle only accepts Dates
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
 * Convert the error that ended a stream into what we tell the client
 *
 * An unexpected error becomes `internal` without its message, because the message may contain database details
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
 * Turn incoming rows into rows we can store
 *
 * We check write access and parse dates. We drop rows of another domain. We merge each row onto its stored version and protect it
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
    // the query refuses an id that isn't a UUID. that also ends as `invalid_argument`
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
    // a string like "f" is truthy here but false to Postgres, so we only accept a boolean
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
  const writes = rows
    // a row reached through a many-to-many join, like a wallet held by several users, can be in several domains
    // we only drop it when none of its domains is this one
    .filter(
      (r) =>
        !invalidIdSet.has(r[keys.id] as string) ||
        byId.has(r[keys.id] as string),
    )
    .map((r) => {
      const oldRow = byId.get(r[keys.id] as string)
      return { row: oldRow ? { ...oldRow, ...r } : { ...r }, oldRow }
    })
  if (writes.length === 0) {
    return []
  }
  return config.protect(domainId, writes, caller, store.executor)
}

export interface AcceptOptions {
  /**
   * For a stream, checks that its session is still active. It runs in the same transaction, so a batch can't be stored after its session ended. When not given, the caller must check the session in the store's transaction
   */
  sessionActive?: SyncDeps['sessionActive']
  /**
   * Id of the stream writing. Its listener skips the notifications of these rows
   */
  origin?: string
  /**
   * Wallets the batch claims to be rotating, see `SyncInMessage.rotating`
   */
  rotating?: string[]
  /**
   * Check the claim in `rotating`. We refuse every claim when this is missing
   */
  holdsRotations?: SyncDeps['holdsRotations']
}

export interface Accepted {
  /**
   * The rows stored, including the ones last-write-wins ignored
   */
  rows: Row[]
  /**
   * When the newest row was stored. Unset when last-write-wins kept every stored row
   */
  syncedAt: Date | undefined
}

/**
 * Store an incoming batch in one transaction, the same way a stream does
 *
 * Endpoints that write synced rows outside a stream use it too, so they accept exactly what a stream accepts
 *
 * @throws SessionEndedError when `options.sessionActive` returns false
 * @throws SyncPermissionError when `caller` may only read `domainId`
 * @throws ProtectionError when a row can't be fixed
 * @throws InvalidRowError when a row can't be read
 * @throws WalletLockedError when another session is rotating a wallet a row writes to, or the session no longer holds the rotation lock of a wallet in `options.rotating`
 */
export function acceptWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  incoming: Row[],
  store: SyncStore,
  options: AcceptOptions = {},
): Promise<Accepted> {
  const { sessionActive, origin, rotating = [], holdsRotations } = options
  return store
    .transaction(async (tx) => {
      if (sessionActive && !(await sessionActive(tx.executor))) {
        throw new SessionEndedError('This session has ended')
      }
      const rows = await prepareWrites(config, caller, domainId, incoming, tx)
      // after `prepareWrites`, which holds the grants a takeover of the lock waits on
      if (
        rotating.length > 0 &&
        !(holdsRotations && (await holdsRotations(rotating, tx.executor)))
      ) {
        throw new WalletLockedError(
          'This session no longer holds the rotation lock of this wallet',
        )
      }
      const syncedAt = await tx.upsert(rows, origin)
      return { rows, syncedAt }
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
 * Run the sync protocol for one client connection on one registered table
 *
 * On connect, we send every row changed since `lastOnline`, or every row that isn't deleted on the first connection, plus every deleted row when the client asks for them. Then we push live changes, except the rows this stream stored itself. We store incoming writes, drop rows of other domains, and acknowledge each batch that has an id
 *
 * Any error ends the stream, including a failed live push. We send the client the reason and close the stream ourselves, because Encore does neither when a stream handler throws
 */
export async function runSyncStream(
  config: SyncTableConfig,
  caller: Caller,
  handshake: SyncHandshake,
  stream: SyncStream,
  deps: SyncDeps,
) {
  const { store, events } = deps
  // identifies this stream in the notifications of the rows it stores. Its listener skips those notifications
  // the client already holds them, and the acknowledgement moves its cursor instead
  const origin = crypto.randomUUID()

  const acknowledge = async (batch: string | undefined, syncedAt?: Date) => {
    if (batch !== undefined) {
      await stream.send({ rows: [], ack: batch, syncedAt })
    }
  }

  // the first error that ended the stream
  // we never retry a failed push. the client gets the change in its incremental sync when it reconnects
  let failure: unknown
  const fail = async (err: unknown) => {
    if (failure) {
      return
    }
    failure = err
    try {
      await stream.send({ rows: [], error: toSyncError(err) })
    } catch {
      // the client is already gone
    }
    stream.close()
  }

  const push = async (payload: Changes) => {
    if (payload.origin === origin || failure) {
      return
    }
    try {
      const rows = await store.selectByIdsInDomain(
        handshake.domainId,
        payload.ids,
      )
      if (rows.length === 0) {
        return
      }
      // Encore only checks the session at the handshake. a session ended during the stream is caught here and in `acceptWrites`
      if (!(await deps.sessionActive(store.executor))) {
        throw new SessionEndedError('This session has ended')
      }
      // access can be revoked, or a rotation can start, while the stream is open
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

  // notifications wait until the initial rows are sent, then push one at a time in the order they arrived
  let initialSent!: () => void
  let pushes = new Promise<void>((resolve) => (initialSent = resolve))
  const listener = (payload: Changes) => {
    pushes = pushes.then(() => push(payload))
    return pushes
  }

  // the client reconnects from its cursor, and its incremental sync sends the rows we missed
  const lost = () =>
    void fail(
      new Error('Missed change notifications, the client must reconnect'),
    )

  try {
    if (!(await config.canAccess(caller, handshake.domainId, store.executor))) {
      throw new SyncPermissionError(
        `You do not have permission to access this "${config.name}" domain`,
      )
    }

    // listening before the select, so a row committed in between is queued instead of lost
    events.onLost(lost)
    events.onChange(listener)
    await events.ensureListening()

    const initialRows = await store.selectInitial(handshake.domainId, {
      since: handshake.lastOnline
        ? new Date(handshake.lastOnline.valueOf() - LAST_ONLINE_MARGIN)
        : undefined,
      withDeleted: handshake.withDeleted,
    })

    // sent even without rows, so the client knows the initial sync is done
    await stream.send({ rows: initialRows, initial: true })
    initialSent()

    for await (const incoming of stream) {
      const { syncedAt } = await acceptWrites(
        config,
        caller,
        handshake.domainId,
        incoming.rows,
        store,
        {
          sessionActive: deps.sessionActive,
          origin,
          rotating: incoming.rotating,
          holdsRotations: deps.holdsRotations,
        },
      )
      await acknowledge(incoming.batch, syncedAt)
    }
  } catch (err) {
    await fail(err)
  } finally {
    events.offChange(listener)
    events.offLost(lost)
    // if we failed before sending the initial rows, the queued notifications still need to finish. they skip their push once the stream failed
    initialSent()
  }

  if (failure) {
    throw failure
  }
}
