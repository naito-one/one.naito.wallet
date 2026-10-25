import type { Executor } from '../db/database'
import { isRefusedValue } from '../lib/postgres'
import { FINAL_REFUSALS, MAX_CLOCK_SKEW } from '../lib/shared'
import { getRegistration } from './registry'
import {
  Caller,
  Changes,
  FutureRowError,
  InvalidRowError,
  ParentRefusedError,
  ProtectionError,
  Row,
  SessionEndedError,
  SyncDomainType,
  SyncError,
  SyncEvents,
  SyncPermissionError,
  SyncStore,
  SyncTableConfig,
  WalletLockedError,
  WalletNotFoundError,
  InitialSyncFilter,
} from './types'

export interface SyncHandshake {
  /**
   * Name of the domain type, such as `user` or `wallet`. The stream carries every registration of it
   */
  domainType: string
  /**
   * The domain to scope this stream to
   */
  domainId: string
  /**
   * JSON object giving the latest `syncedAt` the client received for each registration, by name. A registration left out gets a first sync
   *
   * JSON, because a handshake travels as query parameters, which can't hold an object
   */
  cursors?: string
  /**
   * Registrations whose deleted rows we also send, however old. A client resyncing a domain asks for them, because it may hold rows a first sync would leave out
   */
  withDeleted?: string[]
}

/**
 * How far before its cursor an incremental sync of a registration starts, in ms
 */
// a row gets its `syncedAt` when written, but is only visible once its transaction commits
// a row committed after the client's last row can still carry an older `syncedAt`, so it would fall before the cursor
// sending a row twice is harmless
export const LAST_ONLINE_MARGIN = 60 * 1000

/**
 * How many rows each message of the initial sync carries at most
 *
 * The client stores each message in its own transaction and moves the cursor after it, so a large domain doesn't hold its local database in one long transaction
 */
export const INITIAL_PAGE_SIZE = 500

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Rows of one wallet that the client sealed under the new key of a rotation it runs
 */
export interface RotationClaim {
  walletId: string
  ids: string[]
}

/**
 * The rows of a batch for one registration of the stream's domain type
 */
export interface Segment {
  /**
   * Name of the registration
   */
  table: string
  rows: Row[]
}

export interface SyncInMessage {
  /**
   * Id chosen by the client. We send it back in `SyncOutMessage.ack` once the batch is handled. Without it, we send no acknowledgement
   */
  batch?: string
  /**
   * We store them in this order, in one transaction, so a child's checks see the parent stored before it. The client sends them in registry order
   */
  segments: Segment[]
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
  /**
   * Name of the registration the row was sent under
   */
  table: string
  id: string
  error: SyncError
}

export interface SyncOutMessage {
  /**
   * Name of the registration `rows` belong to. Unset on a message without rows
   */
  table?: string
  rows: Row[]
  /**
   * Set on the last page of the initial sync of `table`. We send it even without rows, so the client knows the initial sync of that registration is done
   *
   * We send the registrations in registry order, then live changes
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
   * We will never accept a row refused with a code of `FINAL_REFUSALS`, and push our version of it after the acknowledgement. We may accept one refused as `unavailable` once the rotation ends, as `out_of_range` once our clock catches up, or as `aborted` once its parent is stored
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
   * Get the rotation locks of the wallets among `walletIds` that have one. Reads through `executor`
   */
  rotationLocks: (
    walletIds: string[],
    executor: Executor,
  ) => Promise<{ walletId: string; sessionId: string; leaseId: string }[]>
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
    return {
      code: 'unavailable',
      message: err.message,
      ...(err.leaseId ? { leaseId: err.leaseId } : {}),
    }
  }
  if (err instanceof WalletNotFoundError) {
    return { code: 'not_found', message: err.message }
  }
  if (err instanceof FutureRowError) {
    return { code: 'out_of_range', message: err.message }
  }
  if (err instanceof ParentRefusedError) {
    return { code: 'aborted', message: err.message }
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
  /**
   * Name of the registration the row was sent under
   */
  table: string
  id: string
  /**
   * A `SyncPermissionError`, `ProtectionError`, `InvalidRowError`, `FutureRowError`, `WalletLockedError` or `ParentRefusedError`. `toSyncError` gives its code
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
      refused.push({ table: config.name, id, error: err as Error })
    }
  }
  return { rows, refused }
}

/**
 * Returns true if `caller` may write to `domainId`, and false if they may only read it
 *
 * @throws SyncPermissionError when the caller has no access to the domain
 * @throws WalletLockedError or WalletNotFoundError from the domain type's access checks
 */
async function mayWrite(
  domainType: SyncDomainType,
  caller: Caller,
  domainId: string,
  executor: Executor,
): Promise<boolean> {
  if (await domainType.canWrite(caller, domainId, executor)) {
    return true
  }
  if (!(await domainType.canAccess(caller, domainId, executor))) {
    throw new SyncPermissionError(
      `You no longer have access to this "${domainType.name}" domain`,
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
    store.selectByIdsInDomain(config, domainId, ids),
    store.selectIdsOutsideDomain(config, domainId, ids),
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
  rotationLocks?: SyncDeps['rotationLocks']
}

/**
 * The rows of one registration we stored, and the ones we refused
 */
interface Stored {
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

export interface Accepted {
  /**
   * The rows stored per registration, in the order of the batch, including the ones last-write-wins ignored
   */
  stored: Segment[]
  /**
   * When the newest row of the batch was stored. Unset when last-write-wins kept every stored row, or when we stored none
   */
  syncedAt: Date | undefined
  refused: Refusal[]
}

/**
 * The newer of two sync times, either of which can be unset
 */
function newest(a: Date | undefined, b: Date | undefined): Date | undefined {
  return a && b ? (a > b ? a : b) : (a ?? b)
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
): Promise<Stored> {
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
  // lease of each claimed wallet's lock, for the wallets whose lock the session doesn't hold
  const lost = new Map<string, string | null>()
  if (claimed.length > 0) {
    // the access checks locked the grants of these wallets. A takeover waits for those grant locks, so the rotation lock can't move before we commit
    const walletIds = [...new Set(claimed.map((id) => claims.get(id)!))]
    const locks = options.rotationLocks
      ? await options.rotationLocks(walletIds, store.executor)
      : []
    for (const walletId of walletIds) {
      const lock = locks.find((l) => l.walletId === walletId)
      if (lock?.sessionId !== caller.sessionId) {
        lost.set(walletId, lock?.leaseId ?? null)
      }
    }
  }
  const lostIds = claimed.filter((id) => lost.has(claims.get(id)!))

  const kept = prepared.filter(
    (row) => !lostIds.includes(row[keys.id] as string),
  )
  const syncedAt = await store.upsert(config, kept, options.origin)
  return {
    rows: kept,
    syncedAt,
    refused: lostIds.map((id) => ({
      table: config.name,
      id,
      error: new WalletLockedError(
        'This session no longer holds the rotation lock of this wallet',
        lost.get(claims.get(id)!)!,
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
): Promise<Stored> {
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
        refused: [
          { table: config.name, id: rows[0]![config.keys.id] as string, error },
        ],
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
 * Split `rows` into the ones to store and the ones whose parent was refused earlier in the batch, which we refuse as `aborted`
 *
 * @param refusedIds The ids refused so far in the batch, per SQL table name
 */
function refuseOrphans(
  config: SyncTableConfig,
  rows: Row[],
  refusedIds: Map<string, Set<string>>,
): { rows: Row[]; refused: Refusal[] } {
  const kept: Row[] = []
  const refused: Refusal[] = []
  for (const row of rows) {
    const parent = config.parents.find(({ key, tableName }) =>
      refusedIds.get(tableName)?.has(row[key] as string),
    )
    if (parent) {
      refused.push({
        table: config.name,
        id: row[config.keys.id] as string,
        error: new ParentRefusedError(
          `Parent ${row[parent.key]} in ${parent.tableName} was refused`,
        ),
      })
    } else {
      kept.push(row)
    }
  }
  return { rows: kept, refused }
}

/**
 * Store an incoming batch in one transaction, the same way a stream does
 *
 * Endpoints that write synced rows outside a stream use it too, so they accept exactly what a stream accepts
 *
 * We store the segments in order, and every row we don't refuse. We return the refused rows with the reason. A row whose parent was refused earlier in the batch is refused as `aborted`. An error about the whole batch, such as an ended session or lost access, is thrown and stores nothing
 *
 * @throws SessionEndedError when `options.sessionActive` returns false
 * @throws SyncPermissionError when `caller` has no access to `domainId`
 * @throws InvalidRowError when a row has no id, or a segment names a table outside `domainType`
 * @throws WalletLockedError or WalletNotFoundError from the domain type's access checks, such as while another session rotates the wallet of a wallet domain
 */
export function acceptWrites(
  domainType: SyncDomainType,
  caller: Caller,
  domainId: string,
  segments: Segment[],
  store: SyncStore,
  options: AcceptOptions = {},
): Promise<Accepted> {
  const { sessionActive } = options
  return store.transaction(async (tx) => {
    if (sessionActive && !(await sessionActive(tx.executor))) {
      throw new SessionEndedError('This session has ended')
    }
    const read = segments.map(({ table, rows }) => {
      const config = getRegistration(domainType, table)
      return { config, incoming: rows, ...readRows(config, rows) }
    })
    if (!(await mayWrite(domainType, caller, domainId, tx.executor))) {
      const error = new SyncPermissionError(
        `You can only read this "${domainType.name}" domain`,
      )
      return {
        stored: [],
        syncedAt: undefined,
        refused: read.flatMap(({ config, incoming }) =>
          incoming.map((row) => ({
            table: config.name,
            id: row[config.keys.id] as string,
            error,
          })),
        ),
      }
    }

    const accepted: Accepted = { stored: [], syncedAt: undefined, refused: [] }
    const refusedIds = new Map<string, Set<string>>()
    for (const { config, rows: readable, refused: unreadable } of read) {
      const { rows, refused: orphans } = refuseOrphans(
        config,
        readable,
        refusedIds,
      )
      const stored: Stored =
        rows.length > 0
          ? await storeOrSplit(config, caller, domainId, rows, tx, options)
          : { rows: [], syncedAt: undefined, refused: [] }
      const refused = [...unreadable, ...orphans, ...stored.refused]
      const ids = refusedIds.get(config.tableName) ?? new Set()
      for (const { id } of refused) {
        ids.add(id)
      }
      refusedIds.set(config.tableName, ids)
      accepted.stored.push({ table: config.name, rows: stored.rows })
      accepted.syncedAt = newest(accepted.syncedAt, stored.syncedAt)
      accepted.refused.push(...refused)
    }
    return accepted
  })
}

/**
 * The filter of the initial sync of each registration of `domainType`, in registry order
 *
 * @throws InvalidRowError when the cursors aren't a JSON object of dates, or name a registration outside `domainType`
 */
function initialFilters(
  domainType: SyncDomainType,
  handshake: SyncHandshake,
): InitialSyncFilter[] {
  let cursors: Record<string, unknown> = {}
  if (handshake.cursors !== undefined) {
    try {
      cursors = JSON.parse(handshake.cursors)
    } catch {
      throw new InvalidRowError('The cursors are not valid JSON')
    }
    if (typeof cursors !== 'object' || cursors === null) {
      throw new InvalidRowError('The cursors are not an object')
    }
  }
  for (const name of [
    ...Object.keys(cursors),
    ...(handshake.withDeleted ?? []),
  ]) {
    getRegistration(domainType, name)
  }
  return domainType.registrations.map((config) => {
    const cursor = cursors[config.name]
    if (cursor === undefined) {
      return { withDeleted: handshake.withDeleted?.includes(config.name) }
    }
    const date = new Date(cursor as string)
    if (typeof cursor !== 'string' || isNaN(date.valueOf())) {
      throw new InvalidRowError(`The cursor of "${config.name}" is not a date`)
    }
    return {
      since: new Date(date.valueOf() - LAST_ONLINE_MARGIN),
      withDeleted: handshake.withDeleted?.includes(config.name),
    }
  })
}

/**
 * Run the sync protocol for one client connection on one domain, carrying every registration of its domain type
 *
 * On connect, we send each registration's rows changed since its cursor, or every row that isn't deleted on a first sync, plus every deleted row when the client asks for them. We read them in one snapshot, and send them in registry order, in pages, the last page of each registration marked `initial`. Then we push live changes, except the rows this stream stored itself. We store incoming writes, drop rows of other domains, and acknowledge each batch that has an id, with the rows we refused. Then we push our version of each row we refused for good
 *
 * Any other error ends the stream, including a failed live push. We send the client the reason and close the stream ourselves, because Encore does neither when a stream handler throws
 */
export async function runSyncStream(
  domainType: SyncDomainType,
  caller: Caller,
  handshake: SyncHandshake,
  stream: SyncStream,
  deps: SyncDeps,
) {
  const { store, events } = deps
  const { domainId } = handshake
  // identifies this stream in the notifications of the rows it stores. Its listeners skip those notifications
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
            refused: refused.map(({ table, id, error }) => ({
              table,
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

  // send our version of the rows of `ids` in this domain, under each registration of `configs`. an id outside the domain sends nothing
  const pushIds = async (configs: SyncTableConfig[], ids: string[]) => {
    if (failure) {
      return
    }
    try {
      const found: Segment[] = []
      for (const config of configs) {
        const rows = await store.selectByIdsInDomain(config, domainId, ids)
        if (rows.length > 0) {
          found.push({ table: config.name, rows })
        }
      }
      if (found.length === 0) {
        return
      }
      // Encore only checks the session at the handshake. a session ended during the stream is caught here and in `acceptWrites`
      if (!(await deps.sessionActive(store.executor))) {
        throw new SessionEndedError('This session has ended')
      }
      // access can be revoked, or a rotation can start, while the stream is open
      if (!(await domainType.canAccess(caller, domainId, store.executor))) {
        throw new SyncPermissionError(
          `You no longer have access to this "${domainType.name}" domain`,
        )
      }
      for (const segment of found) {
        await stream.send(segment)
      }
    } catch (err) {
      await fail(err)
    }
  }

  // notifications wait until the initial rows are sent, then push one at a time in the order they arrived
  // one queue per stream, so a parent's change is pushed before its child's even when they are in different tables
  let initialSent!: () => void
  let pushes = new Promise<void>((resolve) => (initialSent = resolve))
  const queuePush = (configs: SyncTableConfig[], ids: string[]) => {
    pushes = pushes.then(() => pushIds(configs, ids))
    return pushes
  }
  // one listener per channel. a change to a table shared by several registrations, like wallet_grants, is pushed under each of them
  const channels = [
    ...new Set(domainType.registrations.map((config) => config.channel)),
  ]
  const listeners = channels.map((channel) => {
    const configs = domainType.registrations.filter(
      (config) => config.channel === channel,
    )
    return {
      channel,
      listener: (payload: Changes) =>
        payload.origin === origin ? pushes : queuePush(configs, payload.ids),
    }
  })

  // the client reconnects from its cursors, and its incremental sync sends the rows we missed
  const lost = () =>
    void fail(
      new Error('Missed change notifications, the client must reconnect'),
    )

  try {
    const filters = initialFilters(domainType, handshake)
    if (!(await domainType.canAccess(caller, domainId, store.executor))) {
      throw new SyncPermissionError(
        `You do not have permission to access this "${domainType.name}" domain`,
      )
    }

    // listening before the select, so a row committed in between is queued instead of lost
    events.onLost(lost)
    for (const { channel, listener } of listeners) {
      events.onChange(channel, listener)
    }
    await Promise.all(
      listeners.map(({ channel }) => events.ensureListening(channel)),
    )

    // one snapshot, so a child is never read without the parent committed with it
    const initialRows = await store.snapshot(async (snapshot) => {
      const rows: Row[][] = []
      for (const [i, config] of domainType.registrations.entries()) {
        rows.push(await snapshot.selectInitial(config, domainId, filters[i]!))
      }
      return rows
    })

    for (const [i, config] of domainType.registrations.entries()) {
      const rows = initialRows[i]!
      let sent = 0
      // sent even without rows, so the client knows the initial sync of this registration is done
      do {
        const page = rows.slice(sent, sent + INITIAL_PAGE_SIZE)
        sent += page.length
        await stream.send({
          table: config.name,
          rows: page,
          ...(sent === rows.length ? { initial: true } : {}),
        })
      } while (sent < rows.length)
    }
    initialSent()

    for await (const incoming of stream) {
      const accepted = await acceptWrites(
        domainType,
        caller,
        domainId,
        incoming.segments,
        store,
        {
          sessionActive: deps.sessionActive,
          origin,
          rotating: incoming.rotating,
          rotationLocks: deps.rotationLocks,
        },
      )
      await acknowledge(incoming.batch, accepted)
      // the client deletes these rows. the acknowledgement moved its cursor past our version of them, so no incremental sync would send it again
      // queued behind the acknowledgement, so the client deletes before it receives our version
      const final = accepted.refused.filter(
        ({ id, error }) =>
          // Postgres can't compare an id that isn't a UUID, and we never stored one
          UUID.test(id) && FINAL_REFUSALS.includes(toSyncError(error).code),
      )
      for (const config of domainType.registrations) {
        const ids = final
          .filter(({ table }) => table === config.name)
          .map(({ id }) => id)
        if (ids.length > 0) {
          void queuePush([config], ids)
        }
      }
    }
  } catch (err) {
    await fail(err)
  } finally {
    for (const { channel, listener } of listeners) {
      events.offChange(channel, listener)
    }
    events.offLost(lost)
    // if we failed before sending the initial rows, the queued notifications still need to finish. they skip their push once the stream failed
    initialSent()
  }

  if (failure) {
    throw failure
  }
}
