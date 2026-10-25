import type { Executor } from '../db/database'
import { isRefusedValue } from '../lib/postgres'
import { FINAL_REFUSALS, MAX_CLOCK_SKEW } from '../lib/shared'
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Rows of one wallet that the client sealed under the new key of a rotation it runs
 */
export interface RotationClaim {
  walletId: string
  ids: string[]
}

export interface SyncInMessage {
  /**
   * Id chosen by the client. We send it back in `SyncOutMessage.ack` once the batch is handled. Without it, we send no acknowledgement
   */
  batch?: string
  rows: Row[]
  /**
   * The rows of this batch sealed under the new key of a rotation the client runs (docs/security-whitepaper.md, Section 8.3)
   *
   * We refuse those rows unless the session still holds the rotation lock of their wallet. Once another session took the rotation over, nobody else will ever hold that key
   */
  rotating?: RotationClaim[]
}

/**
 * A row of a batch we refused, and why
 */
export interface RefusedRow {
  id: string
  error: SyncError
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
   * The `batch` of an incoming message we handled. Each of its rows was stored, dropped for belonging to another domain, or listed in `refused`
   */
  ack?: string
  /**
   * When the newest row of the batch was stored. Sent with `ack`. The client moves its cursor to it, because we never push its own writes back to it
   *
   * Unset when last-write-wins kept every stored row, or when we stored none
   */
  syncedAt?: Date
  /**
   * Rows of the acknowledged batch we refused. Sent with `ack`
   *
   * We will never accept a row refused with a code of `FINAL_REFUSALS`, and push our version of it after the acknowledgement. We may accept one refused as `unavailable` once the rotation ends, or as `out_of_range` once our clock catches up
   */
  refused?: RefusedRow[]
  /**
   * Set on the last message before the server closes the stream. We close it on an error about the whole domain or the session, never for a refused row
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
   * Returns the wallets among `walletIds` whose rotation lock is held by the session of the stream. Reads through `executor`
   */
  heldRotations: (walletIds: string[], executor: Executor) => Promise<string[]>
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
 * Convert an error that ends a stream or refuses a row into the error we send the client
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
 * A row we refused, and why
 */
export interface Refusal {
  id: string
  /**
   * A `SyncPermissionError`, `ProtectionError`, `InvalidRowError`, `FutureRowError` or `WalletLockedError`. `toSyncError` gives its code
   */
  error: Error
}

/**
 * Parse the dates of each incoming row, and check the columns the engine reads
 *
 * @returns The rows to store, and the rows refused
 * @throws InvalidRowError when a row has no id, because we couldn't tell the client which row we refused
 */
function readRows(
  config: SyncTableConfig,
  incoming: Row[],
): { rows: Row[]; refused: Refusal[] } {
  const { keys } = config
  const latest = Date.now() + MAX_CLOCK_SKEW
  const rows: Row[] = []
  const refused: Refusal[] = []
  for (const row of incoming) {
    const id = row[keys.id]
    // we don't check that the id is a UUID. Postgres refuses it when we store the row, and so do we, as `invalid_argument`
    if (typeof id !== 'string' || id === '') {
      throw new InvalidRowError(`A row has no "${keys.id}"`)
    }
    try {
      const parsed = parseDates(row, config.dateKeys)
      const opTime = parsed[keys.opTime]
      if (!(opTime instanceof Date)) {
        throw new InvalidRowError(`Row ${id} has no "${keys.opTime}"`)
      }
      if (opTime.valueOf() > latest) {
        throw new FutureRowError(
          `Row ${id} is dated too far ahead of the server's clock`,
        )
      }
      // a string like "f" is truthy here but false to Postgres, so we only accept a boolean
      if (
        parsed[keys.deleted] !== undefined &&
        typeof parsed[keys.deleted] !== 'boolean'
      ) {
        throw new InvalidRowError(
          `Row ${id} has a "${keys.deleted}" that isn't a boolean`,
        )
      }
      rows.push(parsed)
    } catch (err) {
      refused.push({ id, error: err as Error })
    }
  }
  return { rows, refused }
}

/**
 * Returns true if `caller` may write to `domainId`, and false if they may only read it
 *
 * @throws SyncPermissionError when the caller has no access to the domain
 * @throws WalletLockedError or WalletNotFoundError from the table's access checks
 */
async function mayWrite(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  executor: Executor,
): Promise<boolean> {
  if (await config.canWrite(caller, domainId, executor)) {
    return true
  }
  if (!(await config.canAccess(caller, domainId, executor))) {
    throw new SyncPermissionError(
      `You no longer have access to this "${config.name}" domain`,
    )
  }
  return false
}

/**
 * Turn rows read from the client into rows we can store
 *
 * We drop rows of another domain. We merge each row onto its stored version and protect it
 */
async function prepareWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  rows: Row[],
  store: SyncStore,
): Promise<Row[]> {
  const { keys } = config
  const ids = rows.map((r) => r[keys.id] as string)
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
   * Rows the client sealed under the new key of a rotation it runs, per wallet
   */
  rotating?: RotationClaim[]
  /**
   * Check the claims in `rotating`. We refuse every claimed row when this is missing
   */
  heldRotations?: SyncDeps['heldRotations']
}

export interface Accepted {
  /**
   * The rows stored, including the ones last-write-wins ignored
   */
  rows: Row[]
  /**
   * When the newest row was stored. Unset when last-write-wins kept every stored row, or when we stored none
   */
  syncedAt: Date | undefined
  refused: Refusal[]
}

/**
 * Returns true if `err` refuses one row rather than the whole batch
 */
function refusesRow(err: unknown): boolean {
  return (
    err instanceof ProtectionError ||
    err instanceof InvalidRowError ||
    err instanceof FutureRowError ||
    err instanceof WalletLockedError ||
    isRefusedValue(err)
  )
}

/**
 * Merge, protect and store `rows`, except those claimed for a rotation the session no longer holds
 *
 * @throws When a row is refused, an error that makes `refusesRow` return true
 */
async function storeRows(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  rows: Row[],
  store: SyncStore,
  options: AcceptOptions,
): Promise<Accepted> {
  const { keys } = config
  const prepared = await prepareWrites(config, caller, domainId, rows, store)

  const claims = new Map<string, string>()
  for (const { walletId, ids } of options.rotating ?? []) {
    for (const id of ids) {
      claims.set(id, walletId)
    }
  }
  const claimed = prepared
    .map((row) => row[keys.id] as string)
    .filter((id) => claims.has(id))
  let lost: string[] = []
  if (claimed.length > 0) {
    // the access checks locked the grants of these wallets. A takeover waits for those grant locks, so the rotation lock can't move before we commit
    const held = new Set(
      options.heldRotations
        ? await options.heldRotations(
            [...new Set(claimed.map((id) => claims.get(id)!))],
            store.executor,
          )
        : [],
    )
    lost = claimed.filter((id) => !held.has(claims.get(id)!))
  }

  const kept = prepared.filter((row) => !lost.includes(row[keys.id] as string))
  const syncedAt = await store.upsert(kept, options.origin)
  return {
    rows: kept,
    syncedAt,
    refused: lost.map((id) => ({
      id,
      error: new WalletLockedError(
        'This session no longer holds the rotation lock of this wallet',
      ),
    })),
  }
}

/**
 * Store `rows` under a savepoint. When a row is refused, split them in halves and store each half the same way, until each refused row is alone
 *
 * A batch without a refused row takes one try
 */
async function storeOrSplit(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  rows: Row[],
  store: SyncStore,
  options: AcceptOptions,
): Promise<Accepted> {
  try {
    return await store.transaction((tx) =>
      storeRows(config, caller, domainId, rows, tx, options),
    )
  } catch (err) {
    if (!refusesRow(err)) {
      throw err
    }
    if (rows.length === 1) {
      const error = isRefusedValue(err)
        ? new InvalidRowError('This row breaks a constraint of its table', {
            cause: err,
          })
        : (err as Error)
      return {
        rows: [],
        syncedAt: undefined,
        refused: [{ id: rows[0]![config.keys.id] as string, error }],
      }
    }
  }
  const middle = Math.ceil(rows.length / 2)
  const first = await storeOrSplit(
    config,
    caller,
    domainId,
    rows.slice(0, middle),
    store,
    options,
  )
  const second = await storeOrSplit(
    config,
    caller,
    domainId,
    rows.slice(middle),
    store,
    options,
  )
  return {
    rows: [...first.rows, ...second.rows],
    // the second half is stored after the first, so its `syncedAt` is newer when it has one
    syncedAt: second.syncedAt ?? first.syncedAt,
    refused: [...first.refused, ...second.refused],
  }
}

/**
 * Store an incoming batch in one transaction, the same way a stream does
 *
 * Endpoints that write synced rows outside a stream use it too, so they accept exactly what a stream accepts
 *
 * We store every row we don't refuse, and return the refused rows with the reason. An error about the whole batch, such as an ended session or lost access, is thrown and stores nothing
 *
 * @throws SessionEndedError when `options.sessionActive` returns false
 * @throws SyncPermissionError when `caller` has no access to `domainId`
 * @throws InvalidRowError when a row has no id
 * @throws WalletLockedError or WalletNotFoundError from the table's access checks, such as while another session rotates the wallet of a wallet domain
 */
export function acceptWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  incoming: Row[],
  store: SyncStore,
  options: AcceptOptions = {},
): Promise<Accepted> {
  const { sessionActive } = options
  return store.transaction(async (tx) => {
    if (sessionActive && !(await sessionActive(tx.executor))) {
      throw new SessionEndedError('This session has ended')
    }
    const { rows, refused } = readRows(config, incoming)
    if (!(await mayWrite(config, caller, domainId, tx.executor))) {
      const error = new SyncPermissionError(
        `You can only read this "${config.name}" domain`,
      )
      return {
        rows: [],
        syncedAt: undefined,
        refused: incoming.map((row) => ({
          id: row[config.keys.id] as string,
          error,
        })),
      }
    }
    if (rows.length === 0) {
      return { rows: [], syncedAt: undefined, refused }
    }
    const stored = await storeOrSplit(
      config,
      caller,
      domainId,
      rows,
      tx,
      options,
    )
    return { ...stored, refused: [...refused, ...stored.refused] }
  })
}

/**
 * Run the sync protocol for one client connection on one registered table
 *
 * On connect, we send every row changed since `lastOnline`, or every row that isn't deleted on the first connection, plus every deleted row when the client asks for them. Then we push live changes, except the rows this stream stored itself. We store incoming writes, drop rows of other domains, and acknowledge each batch that has an id, with the rows we refused. Then we push our version of each row we refused for good
 *
 * Any other error ends the stream, including a failed live push. We send the client the reason and close the stream ourselves, because Encore does neither when a stream handler throws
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

  const acknowledge = async (
    batch: string | undefined,
    { syncedAt, refused }: Accepted,
  ) => {
    if (batch === undefined) {
      return
    }
    await stream.send({
      rows: [],
      ack: batch,
      syncedAt,
      ...(refused.length > 0
        ? {
            refused: refused.map(({ id, error }) => ({
              id,
              error: toSyncError(error),
            })),
          }
        : {}),
    })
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

  // send our version of the rows of `ids` in this domain. we send nothing when none is in it
  const pushIds = async (ids: string[]) => {
    if (failure) {
      return
    }
    try {
      const rows = await store.selectByIdsInDomain(handshake.domainId, ids)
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
  const queuePush = (ids: string[]) => {
    pushes = pushes.then(() => pushIds(ids))
    return pushes
  }
  const listener = (payload: Changes) =>
    payload.origin === origin ? pushes : queuePush(payload.ids)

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
      const accepted = await acceptWrites(
        config,
        caller,
        handshake.domainId,
        incoming.rows,
        store,
        {
          sessionActive: deps.sessionActive,
          origin,
          rotating: incoming.rotating,
          heldRotations: deps.heldRotations,
        },
      )
      await acknowledge(incoming.batch, accepted)
      // the client deletes these rows. the acknowledgement moved its cursor past our version of them, so no incremental sync would send it again
      // queued behind the acknowledgement, so the client deletes before it receives our version
      const final = accepted.refused
        .filter(
          ({ id, error }) =>
            // Postgres can't compare an id that isn't a UUID, and we never stored one
            UUID.test(id) && FINAL_REFUSALS.includes(toSyncError(error).code),
        )
        .map(({ id }) => id)
      if (final.length > 0) {
        void queuePush(final)
      }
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
