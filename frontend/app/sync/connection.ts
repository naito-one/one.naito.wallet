import type { sync } from '../lib/client'
import { FINAL_REFUSALS } from '../lib/shared'
import type { decodeAll, seal } from './codec'
import {
  syncTables,
  tablesOf,
  type ClientSyncTable,
  type DomainType,
  type Row,
  type SyncTableName,
} from './registry'
import type { LocalStore } from './store'

/**
 * Minimal shape needed from a stream
 *
 * Encore's `StreamInOut` matches it, and tests pass a fake
 */
export interface WireStream {
  send(msg: sync.SyncInMessage): Promise<void>
  close(): void
  [Symbol.asyncIterator](): AsyncIterator<sync.SyncOutMessage>
}

export type OpenStream = (handshake: sync.SyncHandshake) => Promise<WireStream>

/**
 * Thrown when a stream ends before the awaited work is done
 */
export class StreamClosedError extends Error {
  constructor(readonly reason?: sync.SyncError) {
    super(reason?.message ?? 'Sync stream closed')
  }
}

/**
 * Rows of one table, uploaded or acknowledged together with the other tables of a batch
 */
export interface Segment {
  table: ClientSyncTable
  rows: Row[]
}

/**
 * Converts rows between their local and their server form. The app's `codec.ts` seals and opens them
 */
export interface SyncCodec {
  seal: typeof seal
  decodeAll: typeof decodeAll
}

interface ConnectionDeps {
  open: OpenStream
  codec: SyncCodec
  store: LocalStore
  onApplied: (table: ClientSyncTable, rows: Row[]) => Promise<void>
  /**
   * Called with the rows of an acknowledged batch the server refused for good, once we deleted them
   *
   * @param refused Every row of the batch the server refused, with the reason
   */
  onDiscarded: (
    table: ClientSyncTable,
    rows: Row[],
    refused: sync.RefusedRow[],
  ) => Promise<void>
  /**
   * Called when a table completed its initial sync. `status` is already `live` when it was the last one
   */
  onLive: (connection: Connection, table: ClientSyncTable) => void
  /**
   * Called when the connection starts or stops working, so the engine knows whether it is idle
   */
  onChange: () => void
  /**
   * Tables whose deleted rows we ask the server for, because this stream downloads its domain again
   */
  withDeleted: SyncTableName[]
}

/**
 * Get the cursor key of `table` in `domainId`. Each table of a stream has its own cursor
 */
export function cursorKey(table: ClientSyncTable, domainId: string): string {
  return `${table.name}:${domainId}`
}

/**
 * Stream of one domain, carrying every table of its domain type
 *
 * Stores what the server sends and uploads batches on request. `closed` settles when the stream ends. Never reconnects by itself
 */
export class Connection {
  status: 'connecting' | 'live' | 'closed' = 'connecting'
  /**
   * Tables whose initial sync completed on this stream
   */
  readonly live = new Set<SyncTableName>()
  /**
   * True once the initial sync of every table completed. A stream that closes without a reason before going live may have been refused for an ended session
   */
  wasLive = false
  /**
   * True if closed by `close()`, not by the server or the network
   */
  stopped = false
  /**
   * True while a server message is being handled
   */
  applying = false
  /**
   * True until the handshake is sent. Waiting for the server's answer doesn't count
   */
  opening = true
  /**
   * Error sent by the server when it ended the stream
   */
  error?: sync.SyncError
  /**
   * Resolves once the initial sync of every table is stored. Rejects if the stream ends first
   */
  readonly ready: Promise<void>
  readonly closed: Promise<void>
  readonly tables: ClientSyncTable[]
  private opened: Promise<WireStream>
  private acks = new Map<
    string,
    {
      segments: Segment[]
      resolve: (refused: sync.RefusedRow[]) => void
      reject: (err: Error) => void
    }
  >()
  private resolveReady!: () => void
  private rejectReady!: (err: Error) => void

  constructor(
    readonly domainType: DomainType,
    readonly domainId: string,
    private deps: ConnectionDeps,
  ) {
    this.tables = tablesOf(domainType)
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve
      this.rejectReady = reject
    })
    // awaited only by uploads
    this.ready.catch(() => {})
    this.opened = this.open()
    void this.opened
      .catch(() => {})
      .finally(() => {
        this.opening = false
        this.deps.onChange()
      })
    this.closed = this.run()
  }

  private async open() {
    const cursors: Record<string, string> = {}
    for (const table of this.tables) {
      const cursor = await this.deps.store.getCursor(
        cursorKey(table, this.domainId),
      )
      if (cursor) {
        cursors[table.name] = cursor.toISOString()
      }
    }
    return this.deps.open({
      domainType: this.domainType,
      domainId: this.domainId,
      cursors:
        Object.keys(cursors).length > 0 ? JSON.stringify(cursors) : undefined,
      withDeleted:
        this.deps.withDeleted.length > 0 ? this.deps.withDeleted : undefined,
    })
  }

  private async run() {
    let stream: WireStream | undefined
    try {
      stream = await this.opened
      if (this.stopped) {
        return
      }
      for await (const message of stream) {
        // covers the whole message, so the connection never looks idle between storing rows and going live
        this.applying = true
        this.deps.onChange()
        try {
          if (message.error) {
            // the server closes the stream right after
            this.error = message.error
            continue
          }
          const table = message.table
            ? this.tables.find((t) => t.name === message.table)
            : undefined
          if (message.table && !table) {
            throw new Error(`Unknown table ${message.table}`)
          }
          if (table && message.rows.length > 0) {
            await this.apply(table, message.rows)
          }
          if (table && message.initial) {
            this.live.add(table.name as SyncTableName)
            if (this.live.size === this.tables.length) {
              this.status = 'live'
              this.wasLive = true
              this.resolveReady()
            }
            this.deps.onLive(this, table)
          }
          if (message.ack) {
            await this.acknowledged(
              message.ack,
              message.syncedAt,
              message.refused,
            )
          }
        } finally {
          this.applying = false
          this.deps.onChange()
        }
      }
    } catch (err) {
      // the cursor didn't move, so reconnecting receives the message again
      console.error(`Sync stream ${this.domainId} failed`, err)
    } finally {
      this.status = 'closed'
      this.deps.onChange()
      stream?.close()
      const closed = new StreamClosedError(this.error)
      this.rejectReady(closed)
      for (const ack of this.acks.values()) {
        ack.reject(closed)
      }
      this.acks.clear()
    }
  }

  /**
   * Store one message of rows of `table`, in its own transaction, and move the cursor of `table` past them
   */
  private async apply(table: ClientSyncTable, wire: Row[]) {
    let syncedAt: Date | undefined
    for (const row of wire) {
      const at = new Date(row.syncedAt as string)
      if (!isNaN(at.valueOf()) && (!syncedAt || at > syncedAt)) {
        syncedAt = at
      }
    }
    if (table === syncTables.wallets) {
      // from the wire form, so a row we can't open still reports it
      await this.deps.store.saveRotationFlags(wire)
    }
    // the cursor moves past unopened rows. they are stored and opened once the keys change
    const { rows, undecoded } = await this.deps.codec.decodeAll(
      table,
      wire,
      this.domainId,
    )
    await this.deps.store.applyRemote(
      table,
      rows,
      syncedAt && { stream: cursorKey(table, this.domainId), syncedAt },
      undecoded,
      this.domainType === 'wallet' ? this.domainId : undefined,
    )
    await this.deps.onApplied(table, rows)
  }

  /**
   * Handle the server storing a batch. The server never pushes our own writes back, so we move the cursors and run `onApplied` as if the rows had arrived
   *
   * We delete the rows refused for good before the next message, because the server pushes its version of them right after
   *
   * @param syncedAt When the newest row of the batch was stored. Unset if last-write-wins kept every row the server had, or if the server stored none
   * @param refused Rows of the batch the server refused
   */
  private async acknowledged(
    batch: string,
    syncedAt?: string,
    refused: sync.RefusedRow[] = [],
  ) {
    const ack = this.acks.get(batch)
    if (!ack) {
      return
    }
    for (const { table, rows } of ack.segments) {
      const codeOf = (row: Row) =>
        refused.find((r) => r.table === table.name && r.id === row.id)?.error
          .code
      const accepted = rows.filter((row) => !codeOf(row))
      if (syncedAt && accepted.length > 0) {
        await this.deps.store.moveCursor({
          stream: cursorKey(table, this.domainId),
          syncedAt: new Date(syncedAt),
        })
      }
      await this.deps.onApplied(table, accepted)
      // a row edited since it was sent is kept, and the server's version loses to it
      const discarded = await this.deps.store.discard(
        table,
        rows.filter((row) => FINAL_REFUSALS.includes(codeOf(row) ?? '')),
      )
      if (discarded.length > 0) {
        await this.deps.onDiscarded(table, discarded, refused)
      }
    }
    this.acks.delete(batch)
    ack.resolve(refused)
  }

  /**
   * Upload a batch once the initial sync is done. Resolves when the server handled it
   *
   * @param segments The rows of each table, in registry order, so the server stores a parent before its children
   * @returns The rows the server refused. It stored the others
   * @throws StreamClosedError if the stream ends first, with the server's error if there is one
   */
  async upload(segments: Segment[]): Promise<sync.RefusedRow[]> {
    await this.ready
    const [stream, sealed] = await Promise.all([
      this.opened,
      Promise.all(
        segments.map(({ table, rows }) =>
          this.deps.codec.seal(table, rows, this.domainId),
        ),
      ),
    ])
    if (this.status === 'closed') {
      throw new StreamClosedError(this.error)
    }
    const rotating = sealed.flatMap((s) => s.rotating)
    const batch = crypto.randomUUID()
    const acked = new Promise<sync.RefusedRow[]>((resolve, reject) =>
      this.acks.set(batch, { segments, resolve, reject }),
    )
    // Encore's send never settles if the socket dies before opening, so we await the acknowledgement instead
    stream
      .send({
        batch,
        segments: segments.map(({ table }, i) => ({
          table: table.name,
          rows: sealed[i]!.wire,
        })),
        ...(rotating.length > 0 ? { rotating } : {}),
      })
      .catch(() => {})
    return acked
  }

  close() {
    this.stopped = true
    this.opened.then(
      (stream) => stream.close(),
      () => {},
    )
  }
}
