import {
  Changes,
  ProtectionError,
  Row,
  SyncEvents,
  SyncPermissionError,
  SyncStore,
  SyncTableConfig,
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
  lastOnline?: Date
}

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
}

/**
 * Minimal shape needed from a stream
 *
 * Encore's `StreamInOut` satisfies this structurally, so tests can pass a plain fake instead
 */
export interface SyncStream {
  send(msg: SyncOutMessage): Promise<void>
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
 * Run the sync protocol for one client connection against one registered table
 *
 * On connect, sends every row changed since `lastOnline`, or every non-deleted row on a first-ever connect
 *
 * Then pushes live changes as they happen, and accepts incoming writes, rejecting any row that belongs to another domain and acknowledging each identified batch once it is stored
 */
export async function runSyncStream(
  config: SyncTableConfig,
  userId: string,
  handshake: SyncHandshake,
  stream: SyncStream,
  deps: SyncDeps,
) {
  if (!(await config.canAccess(userId, handshake.domainId))) {
    throw new SyncPermissionError(
      `You do not have permission to access this "${config.name}" domain, or it doesn't exist`,
    )
  }

  const { keys } = config
  const { store, events } = deps
  // TODO: confirm if echo could fill the RAM if the expected echos never happen
  const echo = new Map<string, Date>()

  const acknowledge = async (batch?: string) => {
    if (batch !== undefined) {
      await stream.send({ rows: [], ack: batch })
    }
  }

  const listener = async (payload: Changes) => {
    const rows = await store.selectByIdsInDomain(
      handshake.domainId,
      payload.ids,
    )
    const filtered = filterEcho(rows, echo, keys.id, keys.opTime)
    if (filtered.length > 0) {
      await stream.send({ rows: filtered })
    }
  }

  try {
    const initialRows = await store.selectInitial(
      handshake.domainId,
      handshake.lastOnline ? { since: handshake.lastOnline } : {},
    )

    // always send even if there are no rows, with initial flag so the client knows the initial sync is done
    // this is used to sync by level and avoid breaking foreign keys
    await stream.send({ rows: initialRows, initial: true })

    await events.ensureListening()
    events.onChange(listener)

    for await (const incoming of stream) {
      const ids = incoming.rows
        .map((r) => r[keys.id] as string | undefined)
        .filter((id): id is string => Boolean(id))

      if (ids.length === 0) {
        await acknowledge(incoming.batch)
        continue
      }

      const [validExisting, invalidIds] = await Promise.all([
        store.selectByIdsInDomain(handshake.domainId, ids),
        store.selectIdsOutsideDomain(handshake.domainId, ids),
      ])

      const byId = new Map(
        validExisting.map((row) => [row[keys.id] as string, row]),
      )
      const invalidIdSet = new Set(invalidIds)

      // merge onto the existing row so the store receives a complete one to upsert
      const toUpsert = await Promise.all(
        incoming.rows
          .filter((r) => !invalidIdSet.has(r[keys.id] as string))
          .map(async (r) => {
            const id = r[keys.id] as string
            const existing = byId.get(id)

            const merged: Row = existing ? { ...existing, ...r } : { ...r }
            const protect = await config.protect(
              handshake.domainId,
              merged,
              existing,
            )
            // record this write so its own echo is filtered out later. do it after call to protect in case that errors out
            echo.set(id, new Date(r[keys.opTime] as string))
            return protect
          }),
      )

      await store.upsert(toUpsert)
      await acknowledge(incoming.batch)
    }
  } catch (err) {
    if (err instanceof SyncPermissionError || err instanceof ProtectionError) {
      throw err
    }
    console.error(`sync stream ("${config.name}") encountered an error:`, err)
  } finally {
    events.offChange(listener)
  }
}
