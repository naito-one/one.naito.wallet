import type { sync } from '../lib/client'
import { decode, encode } from './codec'
import type { ClientSyncTable, Row } from './registry'
import type { LocalStore } from './store'

/**
 * Minimal shape needed from a stream
 *
 * Encore's `StreamInOut` satisfies this structurally, so tests can pass a plain fake instead
 */
export interface WireStream {
  send(msg: sync.SyncInMessage): Promise<void>
  close(): void
  [Symbol.asyncIterator](): AsyncIterator<sync.SyncOutMessage>
}

export type OpenStream = (handshake: sync.SyncHandshake) => Promise<WireStream>

/**
 * Why a stream ended before doing what was awaited of it
 */
export class StreamClosedError extends Error {
  constructor(readonly reason?: sync.SyncError) {
    super(reason?.message ?? 'Sync stream closed')
  }
}

interface ConnectionDeps {
  open: OpenStream
  store: LocalStore
  onApplied: (connection: Connection, rows: Row[]) => Promise<void>
  onLive: (connection: Connection) => void
}

/**
 * One registration's stream for one domain
 *
 * Applies whatever the server sends as it arrives, uploads batches on request, and settles `closed` once the stream ends for any reason. Never reconnects by itself
 */
export class Connection {
  status: 'connecting' | 'live' | 'closed' = 'connecting'
  /**
   * Whether the initial sync completed, which tells a refused handshake from a refused batch
   */
  wasLive = false
  /**
   * Closed by `close()` rather than by the server or the network
   */
  stopped = false
  /**
   * What the server said when it ended the stream
   */
  error?: sync.SyncError
  /**
   * Settles once the initial sync is stored, rejects if the stream ends first
   */
  readonly ready: Promise<void>
  readonly closed: Promise<void>
  private opened: Promise<WireStream>
  private acks = new Map<
    string,
    { resolve: () => void; reject: (err: Error) => void }
  >()
  private resolveReady!: () => void
  private rejectReady!: (err: Error) => void

  constructor(
    readonly key: string,
    readonly table: ClientSyncTable,
    readonly domainId: string,
    private deps: ConnectionDeps,
  ) {
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve
      this.rejectReady = reject
    })
    // awaited only by uploads
    this.ready.catch(() => {})
    this.opened = this.open()
    this.opened.catch(() => {})
    this.closed = this.run()
  }

  private async open() {
    const lastOnline = await this.deps.store.getCursor(this.key)
    return this.deps.open({
      table: this.table.name,
      domainId: this.domainId,
      lastOnline: lastOnline?.toISOString(),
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
        if (message.error) {
          // the server closes the stream right after
          this.error = message.error
          continue
        }
        if (message.rows.length > 0) {
          await this.apply(message.rows)
        }
        if (message.initial) {
          this.status = 'live'
          this.wasLive = true
          this.resolveReady()
          this.deps.onLive(this)
        }
        if (message.ack) {
          this.acks.get(message.ack)?.resolve()
          this.acks.delete(message.ack)
        }
      }
    } catch (err) {
      // a message that failed to apply leaves the cursor where it was, so reconnecting receives it again
      console.error(`Sync stream ${this.key} failed`, err)
    } finally {
      this.status = 'closed'
      stream?.close()
      const closed = new StreamClosedError(this.error)
      this.rejectReady(closed)
      for (const ack of this.acks.values()) {
        ack.reject(closed)
      }
      this.acks.clear()
    }
  }

  private async apply(wire: Row[]) {
    const rows: Row[] = []
    let syncedAt: Date | undefined
    for (const row of wire) {
      const at = new Date(row.syncedAt as string)
      if (!isNaN(at.valueOf()) && (!syncedAt || at > syncedAt)) {
        syncedAt = at
      }
      try {
        rows.push(await decode(this.table, row, this.domainId))
      } catch (err) {
        // TODO: Phase 3, a row that doesn't decrypt yet because its key hasn't arrived should be fetched again once it has, rather than skipped for good
        console.error(
          `Skipping unreadable ${this.table.name} row ${row.id}`,
          err,
        )
      }
    }
    await this.deps.store.applyRemote(
      this.table,
      rows,
      syncedAt && { stream: this.key, syncedAt },
    )
    await this.deps.onApplied(this, rows)
  }

  /**
   * Send one batch once the initial sync is done, resolving when the server has stored it
   *
   * @throws StreamClosedError when the stream ends first, carrying the server's reason if it gave one
   */
  async upload(rows: Row[]) {
    await this.ready
    const [stream, wire] = await Promise.all([
      this.opened,
      Promise.all(rows.map((row) => encode(this.table, row, this.domainId))),
    ])
    if (this.status === 'closed') {
      throw new StreamClosedError(this.error)
    }
    const batch = crypto.randomUUID()
    const acked = new Promise<void>((resolve, reject) =>
      this.acks.set(batch, { resolve, reject }),
    )
    // Encore's send never settles if the socket dies before opening, so the acknowledgement is what gets awaited
    stream.send({ batch, rows: wire }).catch(() => {})
    await acked
  }

  close() {
    this.stopped = true
    this.opened.then(
      (stream) => stream.close(),
      () => {},
    )
  }
}
