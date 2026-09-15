import {
  Caller,
  Changes,
  InvalidRowError,
  ProtectionError,
  Row,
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
}

/**
 * Drop rows this stream just wrote itself, so a client never receives an echo of its own write
 *
 * A row survives if it is absent from the echo map, or if its opTime no longer matches what was recorded, meaning something else has changed it since
 *
 * FIXME: two writes at the exact same opTime from different connections can suppress the wrong one
 */
function filterEcho(
  rows: Row[],
  echo: Map<string, Date>,
  idKey: string,
  opTimeKey: string,
) {
  const result = [...rows]
  for (let i = result.length - 1; i >= 0; --i) {
    const id = result[i]![idKey] as string
    const inEcho = echo.get(id)
    if (inEcho) {
      echo.delete(id)
      const rowOpTime = new Date(result[i]![opTimeKey] as string | Date)
      if (inEcho.valueOf() === rowOpTime.valueOf()) {
        result.splice(i, 1)
      }
    }
  }
  return result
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
  return { code: 'internal', message: 'Internal error' }
}

/**
 * Turn incoming rows into what may be stored, the way a stream accepts a batch: dates parsed, rows of another domain dropped, write access checked, each row merged onto its stored version and protected
 *
 * Shared with endpoints that write synced rows outside a stream, so they accept exactly what a stream would
 *
 * @throws SyncPermissionError when `caller` may only read `domainId`
 * @throws ProtectionError when a row can't be fixed
 * @throws InvalidRowError when a row can't be read
 * @throws WalletLockedError when another session is rotating a wallet a row writes to
 */
export async function prepareWrites(
  config: SyncTableConfig,
  caller: Caller,
  domainId: string,
  incoming: Row[],
  store: SyncStore,
): Promise<Row[]> {
  const { keys } = config
  const rows = incoming.map((r) => parseDates(r, config.dateKeys))
  const ids = rows
    .map((r) => r[keys.id] as string | undefined)
    .filter((id): id is string => Boolean(id))

  if (ids.length === 0) {
    return []
  }

  if (!(await config.canWrite(caller, domainId))) {
    throw new SyncPermissionError(
      `You can only read this "${config.name}" domain`,
    )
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
        return config.protect(domainId, merged, existing, caller)
      }),
  )
}

/**
 * Run the sync protocol for one client connection against one registered table
 *
 * On connect, sends every row changed since `lastOnline`, or every non-deleted row on a first-ever connect
 *
 * Then pushes live changes as they happen, and accepts incoming writes, rejecting any row that belongs to another domain and acknowledging each identified batch once it is stored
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
  const { keys } = config
  const { store, events } = deps
  // TODO: confirm if echo could fill the RAM if the expected echos never happen
  const echo = new Map<string, Date>()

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
      const filtered = filterEcho(rows, echo, keys.id, keys.opTime)
      if (filtered.length === 0) {
        return
      }
      // access checked at the handshake can be dropped while the stream is open, and a rotation can start. a row it re-encrypted must not reach a session that doesn't hold the new key yet, since that session would skip it for good
      if (!(await config.canAccess(caller, handshake.domainId))) {
        throw new SyncPermissionError(
          `You no longer have access to this "${config.name}" domain`,
        )
      }
      await stream.send({ rows: filtered })
    } catch (err) {
      await fail(err)
    }
  }

  try {
    if (!(await config.canAccess(caller, handshake.domainId))) {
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
      const rows = await prepareWrites(
        config,
        caller,
        handshake.domainId,
        incoming.rows,
        store,
      )
      // recorded before storing, so the notification the write causes finds it
      for (const row of rows) {
        echo.set(row[keys.id] as string, row[keys.opTime] as Date)
      }
      await store.upsert(rows)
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
