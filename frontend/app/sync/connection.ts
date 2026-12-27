import type { SyncCursor } from '../db/schema'
import type { sync } from '../lib/client'
import { DEFLATE_FROM, FINAL_REFUSALS } from '../lib/shared'
import { fromBase64, toBase64 } from '../utils'
import type { encode } from './codec'
import {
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

interface ConnectionDeps {
  open: OpenStream
  /**
   * Convert a row to the server's form for an upload
   */
  encode: typeof encode
  store: LocalStore
  /**
   * Store rows in the server's form, received for `domainId`, and move `cursor` with them
   */
  receive: (
    table: ClientSyncTable,
    wire: Row[],
    domainId: string,
    cursor?: SyncCursor,
  ) => Promise<void>
  /**
   * Called with the rows of an acknowledged batch the server stored
   */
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
 * True where the WebView can deflate, which iOS can from Safari 16.4 on
 */
const canDeflate = (() => {
  try {
    new CompressionStream('deflate-raw')
    new DecompressionStream('deflate-raw')
    return true
  } catch {
    return false
  }
})()

/**
 * Read a message the server deflated
 */
async function inflate(
  message: sync.SyncOutMessage,
): Promise<sync.SyncOutMessage> {
  if (message.deflated === undefined) {
    return message
  }
  const stream = new Blob([
    fromBase64(message.deflated) as Uint8Array<ArrayBuffer>,
  ])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
  return JSON.parse(await new Response(stream).text())
}

/**
 * Deflate a message whose JSON is large, when the WebView can
 */
async function deflate(
  message: sync.SyncInMessage,
): Promise<sync.SyncInMessage> {
  const json = JSON.stringify(message)
  if (!canDeflate || json.length < DEFLATE_FROM) {
    return message
  }
  const stream = new Blob([json])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  return { segments: [], deflated: toBase64(bytes) }
}

/**
 * A batch encoded for `Connection.upload`
 */
export interface PreparedBatch {
  segments: Segment[]
  batch: string
  message: sync.SyncInMessage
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
   * True once the server sent anything, even an error
   */
  answered = false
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
    const stored = await this.deps.store.getCursors(
      this.tables.map((table) => cursorKey(table, this.domainId)),
    )
    const cursors: Record<string, string> = {}
    for (const table of this.tables) {
      const cursor = stored.get(cursorKey(table, this.domainId))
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
      deflate: canDeflate || undefined,
    })
  }

  private async run() {
    let stream: WireStream | undefined
    try {
      stream = await this.opened
      if (this.stopped) {
        return
      }
      for await (const received of stream) {
        this.answered = true
        // covers the whole message, so the connection never looks idle between storing rows and going live
        this.applying = true
        this.deps.onChange()
        try {
          const message = await inflate(received)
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
          if (table && (message.rows.length > 0 || message.cursor)) {
            await this.apply(table, message)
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
            await this.acknowledged(message.ack, message.refused, message.kept)
          }
          if (!table && message.cursor) {
            await this.deps.store.moveCursors(
              this.tables.map((t) => ({
                stream: cursorKey(t, this.domainId),
                syncedAt: new Date(message.cursor!),
                caughtUp: this.live.has(t.name as SyncTableName),
              })),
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
   * Store one message of rows of `table`, in its own transaction, with the cursor the server gave it, if any
   */
  private async apply(
    table: ClientSyncTable,
    { rows: wire, cursor, initial }: sync.SyncOutMessage,
  ) {
    const moved = cursor
      ? {
          stream: cursorKey(table, this.domainId),
          syncedAt: new Date(cursor),
          caughtUp: initial === true,
        }
      : undefined
    if (wire.length === 0) {
      await this.deps.store.moveCursors([moved!])
      return
    }
    // the cursor moves past unopened rows. they are stored and opened once the keys change
    await this.deps.receive(table, wire, this.domainId, moved)
  }

  /**
   * Handle the server storing a batch. The server never pushes our own writes back, so we run `onApplied` as if the rows had arrived. The cursors move past them with the server's next cursor
   *
   * We take the stored rows out of the outbox before running `onApplied`, so its hooks see what is still waiting. We replace the rows refused for good with the server's version
   *
   * @param refused Rows of the batch the server refused
   * @param kept The server's version of the rows it refused for good
   */
  private async acknowledged(
    batch: string,
    refused: sync.RefusedRow[] = [],
    kept: sync.Segment[] = [],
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
      await this.deps.store.unqueue(table, accepted)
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
    for (const segment of kept) {
      const table = this.tables.find((t) => t.name === segment.table)
      if (!table) {
        throw new Error(`Unknown table ${segment.table}`)
      }
      await this.deps.receive(table, segment.rows, this.domainId)
    }
    this.acks.delete(batch)
    ack.resolve(refused)
  }

  /**
   * Encode a batch for `upload`, once the initial sync is done, so the keys it brings seal the rows
   *
   * @param segments The rows of each table, in registry order, so the server stores a parent before its children
   * @throws StreamClosedError if the stream ends first, with the server's error if there is one
   */
  async prepare(segments: Segment[]): Promise<PreparedBatch> {
    await this.ready
    const wire = await Promise.all(
      segments.map(({ table, rows }) =>
        Promise.all(
          rows.map((row) => this.deps.encode(table, row, this.domainId)),
        ),
      ),
    )
    const batch = crypto.randomUUID()
    const message = await deflate({
      batch,
      segments: segments.map(({ table }, i) => ({
        table: table.name,
        rows: wire[i]!,
      })),
    })
    return { segments, batch, message }
  }

  /**
   * Upload a batch. Resolves when the server handled it
   *
   * @returns The rows the server refused. It stored the others
   * @throws StreamClosedError if the stream ends first, with the server's error if there is one
   */
  async upload({
    segments,
    batch,
    message,
  }: PreparedBatch): Promise<sync.RefusedRow[]> {
    const stream = await this.opened
    if (this.status === 'closed') {
      throw new StreamClosedError(this.error)
    }
    const acked = new Promise<sync.RefusedRow[]>((resolve, reject) =>
      this.acks.set(batch, { segments, resolve, reject }),
    )
    // Encore's send never settles if the socket dies before opening, so we await the acknowledgement instead
    stream.send(message).catch(() => {})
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
