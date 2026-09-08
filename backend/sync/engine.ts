import {
  Changes,
  Row,
  SyncEvents,
  SyncPermissionError,
  SyncStore,
  SyncTableConfig,
} from "./types";

export interface SyncHandshake {
  /** Which registered table to sync — see `sync/tables/*.ts` for the registered names. */
  table: string;
  /** The domain (e.g. wallet id) to scope this stream to. */
  domainId: string;
  lastOnline?: Date;
}

export interface SyncInMessage {
  rows: Row[];
}

export interface SyncOutMessage {
  rows: Row[];
}

/**
 * Minimal shape needed from a stream. A real Encore `StreamInOut` satisfies
 * this structurally (see `sync.controller.ts`); tests pass a plain fake
 * instead (see `sync/engine.test.ts`).
 */
export interface SyncStream {
  send(msg: SyncOutMessage): Promise<void>;
  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage>;
}

/** Where a table's data lives. No default: `sync.controller.ts` wires up the real Postgres-backed ones; tests pass in-memory fakes. */
export interface SyncDeps {
  store: SyncStore;
  events: SyncEvents;
}

/**
 * Drop rows this stream just wrote itself, so the client doesn't get a useless
 * echo of its own write. A row survives if it's not in the echo map, or its
 * opTime doesn't match what was recorded (something else changed it since).
 *
 * FIXME: two writes at the exact same opTime from different connections could
 * suppress the wrong one. Narrow enough to not block on, worth fixing properly.
 */
function filterEcho(
  rows: Row[],
  echo: Map<string, Date>,
  idKey: string,
  opTimeKey: string,
) {
  const result = [...rows];
  for (let i = result.length - 1; i >= 0; --i) {
    const id = result[i]![idKey] as string;
    const inEcho = echo.get(id);
    if (inEcho) {
      echo.delete(id);
      const rowOpTime = new Date(result[i]![opTimeKey] as string | Date);
      if (inEcho.valueOf() === rowOpTime.valueOf()) {
        result.splice(i, 1);
      }
    }
  }
  return result;
}

/**
 * Run the sync protocol for one client connection against one registered table:
 * - on connect, send everything changed since `lastOnline` (or everything
 *   non-deleted, on a first-ever connect)
 * - push live changes as they happen (via `deps.events`)
 * - accept incoming writes, reject ones for rows outside this connection's
 *   domain, and upsert the rest (`deps.store.upsert` enforces last-write-wins)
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
    );
  }

  const { keys } = config;
  const { store, events } = deps;
  const echo = new Map<string, Date>();

  const listener = async (payload: Changes) => {
    const rows = await store.selectByIdsInDomain(
      handshake.domainId,
      payload.ids,
    );
    const filtered = filterEcho(rows, echo, keys.id, keys.opTime);
    if (filtered.length > 0) {
      await stream.send({ rows: filtered });
    }
  };

  try {
    const initialRows = await store.selectInitial(
      handshake.domainId,
      handshake.lastOnline ? { since: handshake.lastOnline } : {},
    );
    if (initialRows.length > 0) {
      await stream.send({ rows: initialRows });
    }

    await events.ensureListening();
    events.onChange(listener);

    for await (const incoming of stream) {
      const ids = incoming.rows
        .map((r) => r[keys.id] as string | undefined)
        .filter((id): id is string => Boolean(id));

      if (ids.length === 0) {
        continue;
      }

      const [validExisting, invalidIds] = await Promise.all([
        store.selectByIdsInDomain(handshake.domainId, ids),
        store.selectIdsOutsideDomain(handshake.domainId, ids),
      ]);

      const byId = new Map(
        validExisting.map((row) => [row[keys.id] as string, row]),
      );
      const invalidIdSet = new Set(invalidIds);

      // drop writes to rows that belong to a different domain, and merge the
      // rest with their existing row so the store gets a complete row to upsert
      const toUpsert = incoming.rows
        .filter((r) => !invalidIdSet.has(r[keys.id] as string))
        .map((r) => {
          const id = r[keys.id] as string;
          const existing = byId.get(id);

          // record this write so its own echo gets filtered out later
          echo.set(id, new Date(r[keys.opTime] as string));

          const merged: Row = existing ? { ...existing, ...r } : { ...r };
          merged[keys.domain] = handshake.domainId;
          return merged;
        });

      await store.upsert(toUpsert);
    }
  } catch (err) {
    if (err instanceof SyncPermissionError) {
      throw err;
    }
    console.error(`sync stream ("${config.name}") encountered an error:`, err);
  } finally {
    events.offChange(listener);
  }
}
