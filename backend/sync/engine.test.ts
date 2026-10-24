import { beforeEach, describe, expect, it } from 'vitest'
import type { Executor } from '../db/database'
import { accounts } from '../db/schema'
import { MAX_CLOCK_SKEW } from '../lib/shared'
import {
  LAST_ONLINE_MARGIN,
  runSyncStream,
  SyncDeps,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
  SyncStream,
  toSyncError,
} from './engine'
import { defineSyncTable, eachRow, getSyncTable } from './registry'
import {
  Caller,
  Changes,
  FutureRowError,
  InitialSyncFilter,
  InvalidRowError,
  Row,
  SessionEndedError,
  SyncEvents,
  SyncStore,
  SyncTableConfig,
  WalletLockedError,
  WalletNotFoundError,
} from './types'

// runs the sync engine against in-memory fakes, without Postgres or the Encore runtime

/**
 * An in-memory `SyncStore` with the same last-write-wins rule as the real one
 *
 * Reads column names from `config.keys`, like `createDrizzleSyncStore`. Doesn't support `joinDomain`
 */
class FakeSyncStore implements SyncStore {
  // the fake table configs below never read it
  readonly executor = {} as Executor
  private rows = new Map<string, Row>()
  private keys: SyncTableConfig['keys']

  /**
   * @param events Notified of every upsert that stored rows, like the `notify_table_change` trigger
   */
  constructor(
    config: SyncTableConfig,
    private events?: FakeSyncEvents,
  ) {
    this.keys = config.keys
  }

  transaction<T>(fn: (store: SyncStore) => Promise<T>): Promise<T> {
    return fn(this)
  }

  seed(row: Row) {
    this.rows.set(row[this.keys.id] as string, { ...row })
  }

  get(id: string): Row | undefined {
    return this.rows.get(id)
  }

  async selectInitial(
    domainId: string,
    filter: InitialSyncFilter,
  ): Promise<Row[]> {
    return [...this.rows.values()].filter((r) => {
      if (r[this.keys.domain] !== domainId) return false
      if (filter.withDeleted && r[this.keys.deleted]) return true
      return filter.since
        ? (r[this.keys.syncedAt] as Date) >= filter.since
        : !r[this.keys.deleted]
    })
  }

  async selectByIdsInDomain(domainId: string, ids: string[]): Promise<Row[]> {
    const idSet = new Set(ids)
    return [...this.rows.values()].filter(
      (r) =>
        idSet.has(r[this.keys.id] as string) &&
        r[this.keys.domain] === domainId,
    )
  }

  async selectIdsOutsideDomain(
    domainId: string,
    ids: string[],
  ): Promise<string[]> {
    const idSet = new Set(ids)
    return [...this.rows.values()]
      .filter(
        (r) =>
          idSet.has(r[this.keys.id] as string) &&
          r[this.keys.domain] !== domainId,
      )
      .map((r) => r[this.keys.id] as string)
  }

  async upsert(rows: Row[], origin?: string): Promise<Date | undefined> {
    const stored: string[] = []
    let syncedAt: Date | undefined
    for (const row of rows) {
      const id = row[this.keys.id] as string
      const existing = this.rows.get(id)
      if (
        existing &&
        (existing[this.keys.opTime] as Date) >= (row[this.keys.opTime] as Date)
      ) {
        // mirror the `replace_if_newer` trigger
        continue
      }
      // mirror the `stamp_synced_at` trigger
      syncedAt = new Date()
      this.rows.set(id, { ...row, [this.keys.syncedAt]: syncedAt })
      stored.push(id)
    }
    if (stored.length > 0) {
      await this.events?.emit({
        ids: stored,
        action: 'INSERT',
        timestamp: new Date().toISOString(),
        origin,
      })
    }
    return syncedAt
  }
}

/**
 * An in-memory `SyncEvents`. `emit` simulates a NOTIFY
 */
class FakeSyncEvents implements SyncEvents {
  private handlers = new Set<(payload: Changes) => void | Promise<void>>()
  /**
   * Settles once a stream listens for changes. A stream listens right after replying to the handshake
   */
  readonly listening: Promise<void>
  private ready!: () => void

  constructor() {
    this.listening = new Promise<void>((resolve) => (this.ready = resolve))
  }

  async ensureListening(): Promise<void> {}

  onChange(handler: (payload: Changes) => void | Promise<void>): void {
    this.handlers.add(handler)
    this.ready()
  }

  offChange(handler: (payload: Changes) => void | Promise<void>): void {
    this.handlers.delete(handler)
  }

  hasListeners(): boolean {
    return this.handlers.size > 0
  }

  /**
   * Deliver a notification and wait until every listener handled it
   *
   * A failing listener ends its own stream instead of throwing here
   */
  async emit(payload: Changes): Promise<void> {
    await Promise.all([...this.handlers].map((handler) => handler(payload)))
  }
}

/**
 * A `SyncStream` the test pushes messages into and reads sent messages from
 */
class TestStream implements SyncStream {
  readonly sent: SyncOutMessage[] = []
  closed = false
  private queue: { msg: SyncInMessage; handled: () => void }[] = []
  // settles the message the server is handling. The server asks for the next message when done
  private handling?: () => void
  private waiting: ((result: IteratorResult<SyncInMessage>) => void) | null =
    null
  private watchers: {
    predicate: (msg: SyncOutMessage) => boolean
    resolve: (msg: SyncOutMessage) => void
  }[] = []
  private ended = false

  async send(msg: SyncOutMessage): Promise<void> {
    this.sent.push(msg)
    const woken = this.watchers.filter((w) => w.predicate(msg))
    this.watchers = this.watchers.filter((w) => !w.predicate(msg))
    for (const watcher of woken) {
      watcher.resolve(msg)
    }
  }

  /**
   * Wait for a message the server sends, such as the reply to the handshake or an acknowledgement
   *
   * @returns The first message matching `predicate`, one already sent included
   */
  until(predicate: (msg: SyncOutMessage) => boolean): Promise<SyncOutMessage> {
    const found = this.sent.find(predicate)
    if (found) {
      return Promise.resolve(found)
    }
    return new Promise<SyncOutMessage>((resolve) =>
      this.watchers.push({ predicate, resolve }),
    )
  }

  /**
   * Send `msg` to the server
   *
   * @returns A promise settling once the server handled `msg`, acknowledgement included. Also settles when the stream ends
   */
  push(msg: SyncInMessage): Promise<void> {
    if (this.ended) {
      return Promise.resolve()
    }
    return new Promise<void>((handled) => {
      if (this.waiting) {
        const resolve = this.waiting
        this.waiting = null
        this.handling = handled
        resolve({ value: msg, done: false })
      } else {
        this.queue.push({ msg, handled })
      }
    })
  }

  close(): void {
    this.closed = true
    this.end()
  }

  end(): void {
    this.ended = true
    // the server will never finish the message it was handling
    this.settle()
    for (const { handled } of this.queue.splice(0)) {
      handled()
    }
    if (this.waiting) {
      const resolve = this.waiting
      this.waiting = null
      resolve({ value: undefined as never, done: true })
    }
  }

  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage> {
    return {
      next: (): Promise<IteratorResult<SyncInMessage>> => {
        this.settle()
        const next = this.queue.shift()
        if (next) {
          this.handling = next.handled
          return Promise.resolve({ value: next.msg, done: false })
        }
        if (this.ended) {
          return Promise.resolve({ value: undefined as never, done: true })
        }
        return new Promise((resolve) => {
          this.waiting = resolve
        })
      },
    }
  }

  private settle() {
    const handling = this.handling
    this.handling = undefined
    handling?.()
  }
}

/**
 * A registration on the real `accounts` schema, to test the column resolution
 *
 * We don't import `sync/tables/accounts.ts`, because it imports the real database module
 */
const testAccountTable = defineSyncTable({
  name: 'account-test',
  table: accounts,
  columns: {
    id: accounts.id,
    opTime: accounts.opTime,
    deleted: accounts.deleted,
    syncedAt: accounts.syncedAt,
    domain: accounts.walletId,
  },
  // the access checks are table specific and tested against Postgres
  canAccess: async () => true,
  canWrite: async () => true,
  protect: eachRow(async (domainId, row) => {
    // keep the row in the stream's wallet
    return {
      ...row,
      walletId: domainId,
    }
  }),
}) as unknown as SyncTableConfig

const DOMAIN = '11111111-1111-1111-1111-111111111111'
const OTHER_DOMAIN = '22222222-2222-2222-2222-222222222222'
const CALLER: Caller = { userId: 'user-1', sessionId: 'session-1' }

function makeRow(overrides: Partial<Row> = {}): Row {
  return {
    id: crypto.randomUUID(),
    walletId: DOMAIN,
    // the engine never reads the payload, so readable text stands in for ciphertext
    payload: 'Groceries',
    cipherSuite: 'test',
    opTime: new Date('2026-01-01T00:00:00.000Z'),
    deleted: false,
    syncedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('getSyncTable', () => {
  it('refuses an unknown table name as an invalid argument', () => {
    let error: unknown
    try {
      getSyncTable('not-a-table')
    } catch (err) {
      error = err
    }

    expect(toSyncError(error).code).toBe('invalid_argument')
  })
})

describe('sync engine', () => {
  let store: FakeSyncStore
  let events: FakeSyncEvents
  let deps: SyncDeps
  let stream: TestStream
  let handshake: SyncHandshake
  let sessionActive: boolean

  beforeEach(() => {
    events = new FakeSyncEvents()
    store = new FakeSyncStore(testAccountTable, events)
    sessionActive = true
    deps = {
      store,
      events,
      sessionActive: async () => sessionActive,
      holdsRotations: async () => false,
    }
    stream = new TestStream()
    handshake = { table: 'account-test', domainId: DOMAIN }
  })

  function configWith(
    overrides: Partial<SyncTableConfig> = {},
  ): SyncTableConfig {
    return { ...testAccountTable, ...overrides }
  }

  // live pushes, without the handshake reply and acknowledgements
  function pushed() {
    return stream.sent.filter((m) => !m.initial && m.ack === undefined)
  }

  it('replies to the handshake when there are no rows to send', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    expect(await stream.until((m) => m.initial === true)).toEqual({
      rows: [],
      initial: true,
    })

    stream.end()
    await run
  })

  it('sends every row stored since the client was last online, whatever its edit time', async () => {
    // edited offline in January, uploaded in March
    const late = makeRow({
      opTime: new Date('2026-01-01T00:00:00.000Z'),
      syncedAt: new Date('2026-03-01T00:00:00.000Z'),
    })
    const seen = makeRow({
      opTime: new Date('2026-02-01T00:00:00.000Z'),
      syncedAt: new Date('2026-02-01T00:00:00.000Z'),
    })
    store.seed(late)
    store.seed(seen)
    handshake.lastOnline = new Date('2026-02-15T00:00:00.000Z')

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id)).toEqual([late.id])

    stream.end()
    await run
  })

  it('sends every deleted row along with the changes since the client was last online, when the client asks for them', async () => {
    const lastOnline = new Date('2026-02-15T00:00:00.000Z')
    const deleted = makeRow({
      deleted: true,
      syncedAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    const changed = makeRow({ syncedAt: new Date('2026-03-01T00:00:00.000Z') })
    const unchanged = makeRow({
      syncedAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    store.seed(deleted)
    store.seed(changed)
    store.seed(unchanged)
    handshake.lastOnline = lastOnline
    handshake.withDeleted = true

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id).sort()).toEqual(
      [deleted.id, changed.id].sort(),
    )

    stream.end()
    await run
  })

  it('also sends a row stored shortly before the client was last online', async () => {
    const lastOnline = new Date('2026-02-15T00:00:00.000Z')
    // stamped just before the client disconnected, but committed just after. Without the margin, neither sync would see it
    const straddling = makeRow({
      syncedAt: new Date(lastOnline.valueOf() - LAST_ONLINE_MARGIN / 2),
    })
    const older = makeRow({
      syncedAt: new Date(lastOnline.valueOf() - LAST_ONLINE_MARGIN * 2),
    })
    store.seed(straddling)
    store.seed(older)
    handshake.lastOnline = lastOnline

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id)).toEqual([straddling.id])

    stream.end()
    await run
  })

  it('acknowledges a batch once its rows are stored', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      batch: 'batch-2',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    expect(stream.sent.some((m) => m.ack === 'batch-2')).toBe(true)
    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('acknowledges a batch with the time its newest row was stored', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      batch: 'batch-3',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    const ack = await stream.until((m) => m.ack === 'batch-3')
    expect(ack.syncedAt).toEqual(store.get(row.id as string)!.syncedAt)

    stream.end()
    await run
  })

  it('acknowledges a batch without a sync time when last-write-wins kept every stored row', async () => {
    const stored = makeRow({ opTime: new Date('2026-02-01T00:00:00.000Z') })
    store.seed(stored)
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    await stream.push({
      batch: 'batch-4',
      rows: [{ ...stored, opTime: '2026-01-01T00:00:00.000Z' }],
    })

    const ack = await stream.until((m) => m.ack === 'batch-4')
    expect(ack.syncedAt).toBeUndefined()

    stream.end()
    await run
  })

  it('acknowledges a batch even when it drops every row', async () => {
    const foreign = makeRow({ walletId: OTHER_DOMAIN })
    store.seed(foreign)

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    await stream.push({
      batch: 'batch-3',
      rows: [{ id: foreign.id, opTime: new Date().toISOString() }],
    })

    expect(stream.sent.some((m) => m.ack === 'batch-3')).toBe(true)
    expect(store.get(foreign.id as string)).toMatchObject({
      walletId: OTHER_DOMAIN,
    })

    stream.end()
    await run
  })

  it('does not acknowledge rows sent without a batch id', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    expect(store.get(row.id as string)).toBeDefined()
    expect(stream.sent.some((m) => m.ack !== undefined)).toBe(false)

    stream.end()
    await run
  })

  it('refuses the connection as permission denied when the user cannot access the domain', async () => {
    await expect(
      runSyncStream(
        configWith({ canAccess: async () => false }),
        CALLER,
        handshake,
        stream,
        deps,
      ),
    ).rejects.toThrow(/permission/i)

    expect(stream.sent).toHaveLength(1)
    expect(stream.sent[0]!.error?.code).toBe('permission_denied')
    expect(stream.closed).toBe(true)
  })

  it('refuses the connection as unavailable during a rotation', async () => {
    await expect(
      runSyncStream(
        configWith({
          canAccess: async () => {
            throw new WalletLockedError('locked')
          },
        }),
        CALLER,
        handshake,
        stream,
        deps,
      ),
    ).rejects.toThrow(WalletLockedError)
    expect(stream.sent.at(-1)?.error?.code).toBe('unavailable')
  })

  it('refuses the connection as not found once the wallet is gone', async () => {
    await expect(
      runSyncStream(
        configWith({
          canAccess: async () => {
            throw new WalletNotFoundError('gone')
          },
        }),
        CALLER,
        handshake,
        stream,
        deps,
      ),
    ).rejects.toThrow(WalletNotFoundError)
    expect(stream.sent.at(-1)?.error?.code).toBe('not_found')
  })

  it('ends the stream as unavailable when a rotation starts before a live push', async () => {
    let locked = false
    const run = runSyncStream(
      configWith({
        canAccess: async () => {
          if (locked) {
            throw new WalletLockedError('locked')
          }
          return true
        },
      }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await events.listening

    locked = true
    const row = makeRow({ payload: 'Sealed under the new key' })
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow(WalletLockedError)
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('unavailable')
  })

  it('ends the stream of a read-only user who sends a batch', async () => {
    const readable = makeRow()
    store.seed(readable)
    const run = runSyncStream(
      configWith({ canWrite: async () => false }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id)).toEqual([readable.id])

    const row = makeRow()
    await stream.push({
      batch: 'batch-5',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    await expect(run).rejects.toThrow(/only read/)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.some((m) => m.ack === 'batch-5')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
    expect(stream.closed).toBe(true)
  })

  it('ends the stream as unavailable on a batch sealed for a rotation the session no longer holds', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      batch: 'batch-7',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
      rotating: [DOMAIN],
    })

    await expect(run).rejects.toThrow(WalletLockedError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.some((m) => m.ack === 'batch-7')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('unavailable')
  })

  it('refuses a batch from a read-only user even when no row has an id', async () => {
    const run = runSyncStream(
      configWith({ canWrite: async () => false }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await stream.push({ batch: 'batch-6', rows: [{ payload: 'No id' }] })

    await expect(run).rejects.toThrow(/only read/)
    expect(stream.sent.some((m) => m.ack === 'batch-6')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
  })

  it('refuses a batch with a row missing its id as invalid', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    const row = makeRow()
    await stream.push({
      batch: 'batch-7',
      rows: [
        { ...row, opTime: (row.opTime as Date).toISOString() },
        { payload: 'No id', opTime: (row.opTime as Date).toISOString() },
      ],
    })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.some((m) => m.ack === 'batch-7')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
  })

  it.each([
    ['no opTime', { opTime: undefined }],
    ['a deleted flag that is not a boolean', { deleted: 'f' }],
  ])('refuses a row with %s as invalid', async (_, fields) => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    const row: Row = {
      ...makeRow(),
      opTime: new Date().toISOString(),
      ...fields,
    }
    await stream.push({ batch: 'batch-8', rows: [row] })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
  })

  it('refuses a row dated too far in the future as out of range', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    const row = makeRow()
    await stream.push({
      batch: 'batch-9',
      rows: [
        {
          ...row,
          opTime: new Date(
            Date.now() + MAX_CLOCK_SKEW + 60 * 1000,
          ).toISOString(),
        },
      ],
    })

    await expect(run).rejects.toThrow(FutureRowError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('out_of_range')
  })

  it('accepts a row dated ahead by the allowed clock skew', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      rows: [
        {
          ...row,
          opTime: new Date(Date.now() + MAX_CLOCK_SKEW).toISOString(),
        },
      ],
    })
    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('stores a new row', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    expect(store.get(row.id as string)).toMatchObject({
      payload: 'Groceries',
      walletId: DOMAIN,
    })

    stream.end()
    await run
  })

  it('pushes a change written elsewhere to the connected client', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await events.listening

    const row = makeRow({ payload: 'Added by another client' })
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    expect(pushed()[0]!.rows[0]).toMatchObject({
      id: row.id,
      payload: 'Added by another client',
    })

    stream.end()
    await run
  })

  it('ends the stream as permission denied when access is lost before a live push', async () => {
    let access = true
    const run = runSyncStream(
      configWith({ canAccess: async () => access }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await events.listening

    access = false
    const row = makeRow()
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow()
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
  })

  it('ends the stream as unauthenticated when the session ended before a batch', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await events.listening

    sessionActive = false
    const row = makeRow()
    await stream.push({
      batch: 'batch-10',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    await expect(run).rejects.toThrow(SessionEndedError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('unauthenticated')
  })

  it('ends the stream as unauthenticated when the session ended before a live push', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await events.listening

    sessionActive = false
    const row = makeRow()
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow(SessionEndedError)
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('unauthenticated')
  })

  it('pushes an uploaded row to the other clients of its domain, but not back to its uploader', async () => {
    const other = new TestStream()
    const runs = [
      runSyncStream(configWith(), CALLER, handshake, stream, deps),
      runSyncStream(configWith(), CALLER, handshake, other, deps),
    ]
    await Promise.all([
      stream.until((m) => m.initial === true),
      other.until((m) => m.initial === true),
    ])

    const row = makeRow()
    await stream.push({
      batch: 'batch-own',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    expect(
      other.sent
        .filter((m) => !m.initial)
        .flatMap((m) => m.rows.map((r) => r.id)),
    ).toEqual([row.id])
    expect(pushed()).toEqual([])

    stream.end()
    other.end()
    await Promise.all(runs)
  })

  it("applies the table's protect function to an incoming row", async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    // `testAccountTable` moves every row into the stream's wallet
    // protect.db.test.ts tests each real table's protect
    const row = makeRow({ walletId: OTHER_DOMAIN, payload: 'Sneaky' })
    await stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    expect(store.get(row.id as string)).toMatchObject({
      walletId: DOMAIN,
      payload: 'Sneaky',
    })

    stream.end()
    await run
  })

  it('stores an incoming date string as a date', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      rows: [{ ...row, opTime: '2026-01-03T00:00:00.000Z' }],
    })

    expect(store.get(row.id as string)?.opTime).toEqual(
      new Date('2026-01-03T00:00:00.000Z'),
    )

    stream.end()
    await run
  })

  it('ends the stream as invalid when an incoming date does not parse', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    await stream.push({ rows: [{ ...makeRow(), opTime: 'yesterday' }] })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
    expect(stream.closed).toBe(true)
  })

  it('ends the stream with a generic internal error when storing fails', async () => {
    store.upsert = async () => {
      throw new Error('database unavailable')
    }
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push({
      batch: 'batch-4',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    await expect(run).rejects.toThrow('database unavailable')
    expect(stream.sent.some((m) => m.ack === 'batch-4')).toBe(false)
    // database details stay on the server
    expect(stream.sent.at(-1)?.error).toEqual({
      code: 'internal',
      message: 'Internal error',
    })
    expect(stream.closed).toBe(true)
  })

  it('closes the stream and stops listening when a live push fails', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await events.listening

    store.selectByIdsInDomain = async () => {
      throw new Error('database unavailable')
    }
    await events.emit({
      ids: [crypto.randomUUID()],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow('database unavailable')
    expect(stream.sent.at(-1)?.error?.code).toBe('internal')
    expect(stream.closed).toBe(true)
    expect(events.hasListeners()).toBe(false)
  })
})
