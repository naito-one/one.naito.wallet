// fake sync server for the test suites. Only imported from tests

import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { ref, watchEffect } from 'vue'
import type { sync } from '../lib/client'
import { ACCOUNT_SUSPENDED, DEFLATE_FROM, FINAL_REFUSALS } from '../lib/shared'
import type { WireStream } from './connection'
import {
  syncTables,
  tablesOf,
  type ClientSyncTable,
  type DomainType,
  type Row,
  type SyncTableName,
} from './registry'

/**
 * Wait until `predicate` holds, re-running it whenever the reactive state it reads changes
 *
 * The local database is not reactive. Wait for the promise of `reply` or `engine.idle()` instead, then assert
 */
export function until(predicate: () => boolean): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false
    let stop: (() => void) | undefined
    stop = watchEffect(() => {
      if (!predicate()) {
        return
      }
      settled = true
      stop?.()
      resolve()
    })
    if (settled) {
      stop()
    }
  })
}

/**
 * One stream as the server sees it. Records what the client sent and replies to it
 */
export class FakeStream implements WireStream {
  // inflated
  readonly sent: sync.SyncInMessage[] = []
  // as the client sent them
  readonly raw: sync.SyncInMessage[] = []
  closed = false
  private queue: { msg: sync.SyncOutMessage; applied: () => void }[] = []
  // settles the message the engine is handling. The engine asks for the next message when done
  private applying?: () => void
  private waiting?: () => void

  /**
   * Settles once the engine stored this stream's initial sync, or closed the stream
   */
  readonly live: Promise<void>
  private ready!: () => void

  constructor(
    readonly handshake: sync.SyncHandshake,
    private server: FakeServer,
  ) {
    this.live = new Promise<void>((resolve) => (this.ready = resolve))
  }

  /**
   * Send the initial sync of every table not withheld, in registry order. `live` settles only if no table was withheld
   *
   * @param rows The rows of each table
   */
  sendInitial(rows: (table: ClientSyncTable) => Row[]) {
    // like the real server, the grants come before the wallets
    const all = tablesOf(this.handshake.domainType as DomainType)
    const tables = all
      .filter((table) => !this.server.withheld.has(`${table.name}:${this.key}`))
      .sort(
        (a, b) =>
          Number(a === syncTables.wallets) - Number(b === syncTables.wallets),
      )
    const replies = tables.map((table) =>
      this.reply({
        table: table.name,
        rows: rows(table),
        initial: true,
        cursor: this.server.cursorOf(table, this.key).toISOString(),
      }),
    )
    if (tables.length === all.length) {
      void Promise.all(replies).then(this.ready)
    }
  }

  get key() {
    return this.handshake.domainId
  }

  async send(msg: sync.SyncInMessage) {
    this.raw.push(msg)
    const inflated: sync.SyncInMessage = msg.deflated
      ? JSON.parse(
          inflateRawSync(Buffer.from(msg.deflated, 'base64')).toString(),
        )
      : msg
    this.sent.push(inflated)
    this.server.received(this, inflated)
  }

  /**
   * Send `msg`
   *
   * @returns A promise settling once the engine stored `msg`. Also settles when the stream ends
   */
  reply(msg: Partial<sync.SyncOutMessage>): Promise<void> {
    if (this.closed) {
      return Promise.resolve()
    }
    const full = { rows: [], ...msg }
    const json = JSON.stringify(full)
    // like the real server
    const sent =
      this.handshake.deflate && json.length >= DEFLATE_FROM
        ? { rows: [], deflated: deflateRawSync(json).toString('base64') }
        : full
    return new Promise<void>((resolve) => {
      this.queue.push({ msg: sent, applied: resolve })
      this.wake()
    })
  }

  // the real server sends an error, then ends the stream
  fail(code: sync.SyncError['code']) {
    void this.reply({ error: this.server.error(code, this.key) })
    this.end()
  }

  /**
   * Called by the engine once it handled everything the stream sent, refusals included
   */
  close() {
    // a refused stream has no initial sync, so `live` settles here instead
    this.ready()
    this.end()
  }

  /**
   * Stop the stream, from either end
   */
  private end() {
    this.closed = true
    this.server.changed()
    this.wake()
  }

  async *[Symbol.asyncIterator]() {
    try {
      while (true) {
        this.settle()
        const next = this.queue.shift()
        if (next) {
          this.applying = next.applied
          yield next.msg
        } else if (this.closed) {
          return
        } else {
          await new Promise<void>((resolve) => (this.waiting = resolve))
        }
      }
    } finally {
      this.settle()
      for (const { applied } of this.queue.splice(0)) {
        applied()
      }
    }
  }

  private settle() {
    const applying = this.applying
    this.applying = undefined
    applying?.()
  }

  private wake() {
    const waiting = this.waiting
    this.waiting = undefined
    waiting?.()
  }
}

/**
 * Fake server. By default it answers every handshake with its initial sync and acknowledges every batch
 *
 * Logs every event in order
 */
export class FakeServer {
  /**
   * Incremented on every change, so `until` can watch the fake's plain arrays
   */
  readonly changes = ref(0)
  readonly streams: FakeStream[] = []
  readonly log: string[] = []
  readonly stored: Row[] = []
  // initial sync per `table:domainId`, in the server's form
  initial = new Map<string, Row[]>()
  // domains whose handshake is refused
  refused = new Set<string>()
  // domains whose handshake fails with this code, like `unavailable` for a wallet another session is rotating
  failures = new Map<string, sync.SyncError['code']>()
  // domains, or tables as `table:domainId`, whose initial sync waits for `release`
  withheld = new Set<string>()
  // domains whose socket closes before opening, with no reason given. Like a WebSocket refused at the upgrade
  unreachable = new Set<string>()
  // the answer to the engine's session probe
  sessionValid = true
  // in ms
  ackDelay = 0
  // the acknowledgements wait for it, so a test can act while a batch is with the server
  ackGate?: Promise<void>
  acknowledge = true
  // domains whose batches are never acknowledged
  unacknowledged = new Set<string>()
  // the cursor of the last page of each initial sync, and of the message after each acknowledgement. Defaults to the time it is sent
  watermark?: Date
  // the cursor of the initial sync of a `table:domainId`, in place of `watermark`
  cursors = new Map<string, Date>()
  // domains whose batches end the stream with this code, like `unavailable` for a wallet whose rotation started while its stream was open
  batchFailures = new Map<string, sync.SyncError['code']>()
  // wallets whose rotation lock this session doesn't hold. Like the real server, we refuse a row marked `rotating` for one of these wallets
  releasedLocks = new Set<string>()
  // the lease of the rotation lock another session holds, per wallet. Like the real server, an `unavailable` refusal carries it
  leases = new Map<string, string>()
  // the owner of each domain. Like the real server, a `resource_exhausted` refusal names it
  owners = new Map<string, string>()
  // true while the account may not download. A `failed_precondition` refusal then carries the `ACCOUNT_SUSPENDED` detail, like the real server's
  suspended = false
  // the code the server refuses a row with, if any. The acknowledgement lists the refused rows
  refuse?: (row: Row) => sync.SyncError['code'] | undefined
  wallets: Row[] = []
  // wallets `findWallets` never returns. Like the `visible` condition for a caller whose grant is deleted
  invisibleWallets = new Set<string>()
  // the ids of each `findWallets` call, in order
  readonly walletLookups: string[][] = []
  // `findWallets` answers once it settles, so a test can act while a lookup is with the server
  lookupGate?: Promise<void>

  open = async (handshake: sync.SyncHandshake) => {
    const key = handshake.domainId
    if (this.unreachable.has(key)) {
      this.log.push(`unreachable ${key}`)
      this.changed()
      throw new Error('the socket closed before it opened')
    }
    const stream = new FakeStream(handshake, this)
    this.streams.push(stream)
    this.log.push(`open ${stream.key}`)
    this.changed()
    setTimeout(() => {
      if (this.withheld.has(stream.key)) {
        return
      }
      const failure = this.refused.has(stream.key)
        ? 'permission_denied'
        : this.failures.get(stream.key)
      if (failure) {
        stream.fail(failure)
      } else {
        // like the real server, a first sync leaves deleted rows out unless asked for them
        const cursors = JSON.parse(handshake.cursors ?? '{}')
        stream.sendInitial((table) =>
          this.initialRows(table, stream.key).filter(
            (row) =>
              table.name in cursors ||
              handshake.withDeleted?.includes(table.name) ||
              !row.deleted,
          ),
        )
      }
    })
    return stream
  }

  received(stream: FakeStream, msg: sync.SyncInMessage) {
    this.log.push(`send ${stream.key}`)
    this.changed()
    const failure = this.batchFailures.get(stream.key)
    if (failure) {
      setTimeout(() => stream.fail(failure))
      return
    }
    const refused = msg.segments.flatMap(({ table, rows }) =>
      rows.flatMap((row) => {
        const walletId =
          stream.handshake.domainType === 'wallet'
            ? stream.key
            : ((row.walletId ?? row.id) as string)
        const code =
          row.rotating === true && this.releasedLocks.has(walletId)
            ? 'unavailable'
            : this.refuse?.(row)
        return code
          ? [{ table, id: row.id as string, error: this.error(code, walletId) }]
          : []
      }),
    )
    if (refused.length > 0) {
      this.log.push(`refuse ${stream.key}`)
    }
    if (!this.acknowledge || this.unacknowledged.has(stream.key)) {
      return
    }
    const accepted = msg.segments.flatMap(({ table, rows }) =>
      rows.filter(
        (row) => !refused.some((r) => r.table === table && r.id === row.id),
      ),
    )
    setTimeout(async () => {
      await this.ackGate
      this.stored.push(...accepted)
      this.log.push(`ack ${stream.key}`)
      this.changed()
      // like the real server, we send our version of each row refused for good with the acknowledgement
      const kept: sync.Segment[] = []
      for (const r of refused) {
        const version = FINAL_REFUSALS.includes(r.error.code)
          ? this.version(`${r.table}:${stream.key}`, r.id)
          : undefined
        if (!version) {
          continue
        }
        const segment = kept.find((k) => k.table === r.table)
        if (segment) {
          segment.rows.push(version)
        } else {
          kept.push({ table: r.table, rows: [version] })
        }
      }
      void stream.reply({
        ack: msg.batch,
        ...(refused.length > 0 ? { refused } : {}),
        ...(kept.length > 0 ? { kept } : {}),
      })
      // like the real server, we then send the watermark, which moves the cursors past the stored rows
      void stream.reply({
        cursor: (this.watermark ?? new Date()).toISOString(),
      })
    }, this.ackDelay)
  }

  /**
   * Create the error the server refuses with. An `unavailable` one carries the lease of the lock on `walletId`, if any
   */
  error(code: sync.SyncError['code'], walletId: string): sync.SyncError {
    const detail =
      code === 'unavailable'
        ? this.leases.get(walletId)
        : code === 'resource_exhausted'
          ? this.owners.get(walletId)
          : code === 'failed_precondition' && this.suspended
            ? ACCOUNT_SUSPENDED
            : undefined
    return { code, message: code, ...(detail ? { detail } : {}) }
  }

  /**
   * Get the newest version of row `id` the server holds for `table:domainId`, as a stream delivers it
   */
  private version(key: string, id: string): Row | undefined {
    const stored = this.stored.findLast((row) => row.id === id)
    if (stored) {
      return { ...stored, syncedAt: new Date().toISOString() }
    }
    return this.initial.get(key)?.find((row) => row.id === id)
  }

  /**
   * Send the withheld initial sync of every open stream of `key`, a domain or a table as `table:domainId`
   */
  release(key: string) {
    this.withheld.delete(key)
    const [table, domainId] = key.includes(':') ? key.split(':') : [null, key]
    for (const stream of this.opened(domainId!)) {
      if (table) {
        void stream.reply({
          table,
          rows: this.initialRows(syncTables[table as SyncTableName], domainId!),
          initial: true,
          cursor: this.cursorOf(
            syncTables[table as SyncTableName],
            domainId!,
          ).toISOString(),
        })
      } else {
        stream.sendInitial((t) => this.initialRows(t, domainId!))
      }
    }
  }

  cursorOf(table: ClientSyncTable, domainId: string): Date {
    return (
      this.cursors.get(`${table.name}:${domainId}`) ??
      this.watermark ??
      new Date()
    )
  }

  private initialRows(table: ClientSyncTable, domainId: string): Row[] {
    return this.initial.get(`${table.name}:${domainId}`) ?? []
  }

  changed() {
    this.changes.value++
  }

  /**
   * Wait until `predicate` holds over what the server has seen or sent
   */
  until(predicate: () => boolean): Promise<void> {
    return until(() => {
      // read first, so the effect runs again on every change
      void this.changes.value
      return predicate()
    })
  }

  opened(key: string) {
    return this.streams.filter((s) => s.key === key)
  }

  current(key: string) {
    return this.opened(key).find((s) => !s.closed)
  }
}
