import type { sync } from '../lib/client'
import { FINAL_REFUSALS } from '../lib/shared'
import { decodeAll, encode, rotationClaims } from './codec'
import type { ClientSyncTable, Row } from './registry'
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

interface ConnectionDeps {
  open: OpenStream
  store: LocalStore
  onApplied: (connection: Connection, rows: Row[]) => Promise<void>
  /**
   * Called with the rows of an acknowledged batch the server refused for good, once we deleted them
   *
   * @param refused Every row of the batch the server refused, with the reason
   */
  onDiscarded: (
    connection: Connection,
    rows: Row[],
    refused: sync.RefusedRow[],
  ) => Promise<void>
  onLive: (connection: Connection) => void
  /**
   * Called with wallets that stopped rotating, so their streams can retry without waiting for the backoff
   */
  onRotationsCleared: (walletIds: string[]) => void
  /**
   * Called when the connection starts or stops working, so the engine knows whether it is idle
   */
  onChange: () => void
  /**
   * Ask the server for every deleted row too, for a stream downloading its domain again
   */
  withDeleted?: boolean
}

/**
 * Stream of one registration for one domain
 *
 * Stores what the server sends and uploads batches on request. `closed` settles when the stream ends. Never reconnects by itself
 */
export class Connection {
  status: 'connecting' | 'live' | 'closed' = 'connecting'
  /**
   * True once the initial sync completed. A stream that closes without a reason before going live may have been refused for an ended session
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
   * Resolves once the initial sync is stored. Rejects if the stream ends first
   */
  readonly ready: Promise<void>
  readonly closed: Promise<void>
  private opened: Promise<WireStream>
  private acks = new Map<
    string,
    {
      rows: Row[]
      resolve: (refused: sync.RefusedRow[]) => void
      reject: (err: Error) => void
    }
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
    void this.opened
      .catch(() => {})
      .finally(() => {
        this.opening = false
        this.deps.onChange()
      })
    this.closed = this.run()
  }

  private async open() {
    const lastOnline = await this.deps.store.getCursor(this.key)
    return this.deps.open({
      table: this.table.name,
      domainId: this.domainId,
      lastOnline: lastOnline?.toISOString(),
      withDeleted: this.deps.withDeleted || undefined,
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
      console.error(`Sync stream ${this.key} failed`, err)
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

  private async apply(wire: Row[]) {
    let syncedAt: Date | undefined
    for (const row of wire) {
      const at = new Date(row.syncedAt as string)
      if (!isNaN(at.valueOf()) && (!syncedAt || at > syncedAt)) {
        syncedAt = at
      }
    }
    if (this.table.name === 'wallets') {
      // from the wire form, so a row we can't open still reports it
      const cleared = await this.deps.store.saveRotationFlags(wire)
      if (cleared.length > 0) {
        this.deps.onRotationsCleared(cleared)
      }
    }
    // the cursor moves past unopened rows. they are stored and opened once the keys change
    const { rows, undecoded } = await decodeAll(this.table, wire, this.domainId)
    await this.deps.store.applyRemote(
      this.table,
      rows,
      syncedAt && { stream: this.key, syncedAt },
      undecoded,
      this.table.scope === 'wallet' ? this.domainId : undefined,
    )
    await this.deps.onApplied(this, rows)
  }

  /**
   * Handle the server storing a batch. The server never pushes our own writes back, so we move the cursor and run `onApplied` as if the rows had arrived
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
    if (syncedAt) {
      await this.deps.store.moveCursor({
        stream: this.key,
        syncedAt: new Date(syncedAt),
      })
    }
    const codeOf = (row: Row) =>
      refused.find((r) => r.id === row.id)?.error.code
    await this.deps.onApplied(
      this,
      ack.rows.filter((row) => !codeOf(row)),
    )
    // a row edited since it was sent is kept, and the server's version loses to it
    const discarded = await this.deps.store.discard(
      this.table,
      ack.rows.filter((row) => FINAL_REFUSALS.includes(codeOf(row) ?? '')),
    )
    if (discarded.length > 0) {
      await this.deps.onDiscarded(this, discarded, refused)
    }
    this.acks.delete(batch)
    ack.resolve(refused)
  }

  /**
   * Upload a batch once the initial sync is done. Resolves when the server handled it
   *
   * @returns The rows the server refused. It stored the others
   * @throws StreamClosedError if the stream ends first, with the server's error if there is one
   */
  async upload(rows: Row[]): Promise<sync.RefusedRow[]> {
    await this.ready
    // computed in the same tick as `encode`, so the claim lists the same rows that `encode` sealed under a rotation's key
    const rotating = rotationClaims(this.table, rows, this.domainId)
    const [stream, wire] = await Promise.all([
      this.opened,
      Promise.all(rows.map((row) => encode(this.table, row, this.domainId))),
    ])
    if (this.status === 'closed') {
      throw new StreamClosedError(this.error)
    }
    const batch = crypto.randomUUID()
    const acked = new Promise<sync.RefusedRow[]>((resolve, reject) =>
      this.acks.set(batch, { rows, resolve, reject }),
    )
    // Encore's send never settles if the socket dies before opening, so we await the acknowledgement instead
    stream
      .send({
        batch,
        rows: wire,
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
