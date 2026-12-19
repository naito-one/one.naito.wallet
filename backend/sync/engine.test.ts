import { beforeEach, describe, expect, it } from 'vitest'
import type { Executor } from '../db/database'
import { accounts } from '../db/schema'
import { ACCOUNT_SUSPENDED, MAX_CLOCK_SKEW } from '../lib/shared'
import {
  INITIAL_PAGE_SIZE,
  MAX_MESSAGE_SIZE,
  runSyncStream,
  SyncDeps,
  SyncHandshake,
  SyncInMessage,
  toSyncError,
} from './engine'
import {
  defineSyncDomainType,
  defineSyncTable,
  eachRow,
  getSyncTable,
} from './registry'
import { TestStream } from './testStream'
import {
  Caller,
  Changes,
  InitialSyncFilter,
  InvalidRowError,
  Row,
  AccountInactiveError,
  AccountSuspendedError,
  SessionEndedError,
  StorageFullError,
  SyncEvents,
  SyncDomainType,
  SyncStore,
  SyncRefusalError,
  SyncTableConfig,
  Watermark,
} from './types'
import { DateTime } from 'luxon'
import { deflateRawSync, inflateRawSync } from 'node:zlib'

// runs the sync engine against in-memory fakes, without Postgres or the Encore runtime

/**
 * An in-memory `SyncStore` holding the rows of one table, with the same last-write-wins rule as the real one
 *
 * Reads column names from `config.keys`, like `createDrizzleSyncStore`. Doesn't support `joinDomain`
 */
class FakeSyncStore implements SyncStore {
  // the fake domain type below never reads it
  readonly executor = {} as Executor
  private rows = new Map<string, Row>()
  /**
   * What `watermark` returns. A test sets it before a transaction that started earlier would commit
   */
  watermarkAt: Date | undefined

  /**
   * @param events Notified of every upsert that stored rows, like the `notify_table_change` trigger
   */
  constructor(private events?: FakeSyncEvents) {}

  async watermark(): Promise<Date> {
    return this.watermarkAt ?? new Date()
  }

  transaction<T>(fn: (store: SyncStore) => Promise<T>): Promise<T> {
    return fn(this)
  }

  snapshot<T>(fn: (store: SyncStore) => Promise<T>): Promise<T> {
    return fn(this)
  }

  seed(row: Row) {
    this.rows.set(row.id as string, { ...row })
  }

  get(id: string): Row | undefined {
    return this.rows.get(id)
  }

  /**
   * How many rows the store holds. The fake storage usage counts one byte per row
   */
  get size(): number {
    return this.rows.size
  }

  async selectInitial(
    { keys }: SyncTableConfig,
    domainId: string,
    filter: InitialSyncFilter,
  ): Promise<Row[]> {
    return [...this.rows.values()]
      .filter((r) => {
        if (r[keys.domain] !== domainId) return false
        if (filter.withDeleted && r[keys.deleted]) return true
        return filter.since
          ? (r[keys.syncedAt] as Date) >= filter.since
          : !r[keys.deleted]
      })
      .sort(
        (a, b) =>
          (a[keys.syncedAt] as Date).valueOf() -
          (b[keys.syncedAt] as Date).valueOf(),
      )
  }

  async selectByIdsInDomain(
    { keys }: SyncTableConfig,
    domainId: string,
    ids: string[],
  ): Promise<Row[]> {
    const idSet = new Set(ids)
    return [...this.rows.values()].filter(
      (r) => idSet.has(r[keys.id] as string) && r[keys.domain] === domainId,
    )
  }

  async selectIdsOutsideDomain(
    { keys }: SyncTableConfig,
    domainId: string,
    ids: string[],
  ): Promise<string[]> {
    const idSet = new Set(ids)
    return [...this.rows.values()]
      .filter(
        (r) => idSet.has(r[keys.id] as string) && r[keys.domain] !== domainId,
      )
      .map((r) => r[keys.id] as string)
  }

  async upsert(
    { keys }: SyncTableConfig,
    _domainId: string,
    rows: Row[],
    origin?: string,
  ): Promise<void> {
    const stored: string[] = []
    for (const row of rows) {
      const id = row[keys.id] as string
      const existing = this.rows.get(id)
      if (
        existing &&
        (existing[keys.opTime] as Date) >= (row[keys.opTime] as Date)
      ) {
        // mirror the `replace_if_newer` trigger
        continue
      }
      // mirror the `stamp_synced_at` trigger
      this.rows.set(id, { ...row, [keys.syncedAt]: new Date() })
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
  }
}

/**
 * An in-memory `SyncEvents` with one channel. `emit` simulates a NOTIFY
 */
class FakeSyncEvents implements SyncEvents {
  private handlers = new Set<(payload: Changes) => void | Promise<void>>()
  private watermarkHandlers = new Set<
    (watermark: Watermark) => void | Promise<void>
  >()
  /**
   * Called by `publishWatermark` for the watermark to publish. Defaults to now
   */
  watermarkAt: Date | undefined
  /**
   * Settles once a stream listens for changes. A stream listens right after replying to the handshake
   */
  readonly listening: Promise<void>
  private ready!: () => void

  constructor() {
    this.listening = new Promise<void>((resolve) => (this.ready = resolve))
  }

  async ensureListening(): Promise<void> {}

  onChange(
    _channel: string,
    handler: (payload: Changes) => void | Promise<void>,
  ): void {
    this.handlers.add(handler)
    this.ready()
  }

  offChange(
    _channel: string,
    handler: (payload: Changes) => void | Promise<void>,
  ): void {
    this.handlers.delete(handler)
  }

  onWatermark(handler: (watermark: Watermark) => void | Promise<void>): void {
    this.watermarkHandlers.add(handler)
  }

  offWatermark(handler: (watermark: Watermark) => void | Promise<void>): void {
    this.watermarkHandlers.delete(handler)
  }

  async publishWatermark(origin: string): Promise<void> {
    await this.emitWatermark(this.watermarkAt ?? new Date(), origin)
  }

  /**
   * Deliver a watermark and wait until every listener handled it
   */
  async emitWatermark(watermark: Date, origin?: string): Promise<void> {
    await Promise.all(
      [...this.watermarkHandlers].map((handler) =>
        handler({ watermark, origin }),
      ),
    )
  }

  // the fake never loses a notification
  onLost(): void {}

  offLost(): void {}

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
 * A domain type with one registration
 *
 * We don't import `sync/tables/domains.ts`, because it imports the real database module. The access checks are tested against Postgres
 */
const testDomain = defineSyncDomainType({
  name: 'test',
  canAccess: async () => true,
  canWrite: async () => true,
  owner: async () => OWNER,
})

/**
 * A registration on the real `accounts` schema, to test the column resolution
 */
const TABLE = 'account-test'
defineSyncTable({
  name: TABLE,
  table: accounts,
  columns: {
    id: accounts.id,
    opTime: accounts.opTime,
    deleted: accounts.deleted,
    syncedAt: accounts.syncedAt,
    domain: accounts.walletId,
  },
  domainType: testDomain,
  protect: eachRow(async (domainId, row) => {
    // keep the row in the stream's wallet
    return {
      ...row,
      walletId: domainId,
    }
  }),
})

const DOMAIN = '11111111-1111-1111-1111-111111111111'
const OTHER_DOMAIN = '22222222-2222-2222-2222-222222222222'
const CALLER: Caller = { userId: 'user-1', sessionId: 'session-1' }
const OWNER = 'user-2'
const LEASE = '33333333-3333-4333-8333-333333333333'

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
  // what `checkCaller` and `checkWriter` throw, such as a `SessionEndedError` once the session ended
  let callerError: Error | undefined
  // what only `checkWriter` throws, such as an `AccountInactiveError`
  let writerError: Error | undefined
  // storage limit of the domain's owner, in rows
  let storageLimit: number

  beforeEach(() => {
    events = new FakeSyncEvents()
    store = new FakeSyncStore(events)
    callerError = undefined
    writerError = undefined
    storageLimit = Infinity
    deps = {
      store,
      events,
      checkCaller: async () => {
        if (callerError) {
          throw callerError
        }
      },
      checkWriter: async () => {
        if (callerError ?? writerError) {
          throw callerError ?? writerError
        }
      },
      storageUsage: async () => ({ used: store.size, limit: storageLimit }),
    }
    stream = new TestStream()
    handshake = { domainType: testDomain.name, domainId: DOMAIN }
  })

  function domainWith(overrides: Partial<SyncDomainType> = {}): SyncDomainType {
    return { ...testDomain, ...overrides }
  }

  // a batch with rows of the test registration
  function batch(rows: Row[], id?: string): SyncInMessage {
    return { batch: id, segments: [{ table: TABLE, rows }] }
  }

  function cursorAt(date: Date) {
    return JSON.stringify({ [TABLE]: date.toISOString() })
  }

  // live pushes, without the handshake reply, acknowledgements and watermarks
  function pushed() {
    return stream.sent.filter(
      (m) => m.table !== undefined && !m.initial && m.ack === undefined,
    )
  }

  // the watermarks sent, as the cursor of every table
  function watermarks() {
    return stream.sent
      .filter((m) => m.table === undefined && m.cursor !== undefined)
      .map((m) => m.cursor)
  }

  it('replies to the handshake when there are no rows to send, with the watermark as the cursor', async () => {
    store.watermarkAt = new Date('2026-03-01T00:00:00.000Z')
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    expect(await stream.until((m) => m.initial === true)).toEqual({
      table: TABLE,
      rows: [],
      initial: true,
      cursor: store.watermarkAt,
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
    handshake.cursors = cursorAt(new Date('2026-02-15T00:00:00.000Z'))

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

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
    handshake.cursors = cursorAt(lastOnline)
    handshake.withDeleted = [TABLE]

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id).sort()).toEqual(
      [deleted.id, changed.id].sort(),
    )

    stream.end()
    await run
  })

  it('sends a row stored at the very time of the cursor', async () => {
    const cursor = new Date('2026-02-15T00:00:00.000Z')
    // a row stored in the same microsecond as the cursor can still have been committed after it
    const same = makeRow({ syncedAt: cursor })
    const older = makeRow({ syncedAt: new Date(cursor.valueOf() - 1) })
    store.seed(same)
    store.seed(older)
    handshake.cursors = cursorAt(cursor)

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const initial = await stream.until((m) => m.initial === true)
    expect(initial.rows.map((r) => r.id)).toEqual([same.id])

    stream.end()
    await run
  })

  it('sends the initial rows in pages, oldest first, with only the last page marked initial', async () => {
    const rows = Array.from({ length: INITIAL_PAGE_SIZE + 1 }, (_, i) =>
      makeRow({ syncedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)) }),
    )
    for (const row of [...rows].reverse()) {
      store.seed(row)
    }

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)

    expect(
      stream.sent.map((m) => ({ size: m.rows.length, initial: m.initial })),
    ).toEqual([
      { size: INITIAL_PAGE_SIZE, initial: undefined },
      { size: 1, initial: true },
    ])
    expect(stream.sent.flatMap((m) => m.rows.map((r) => r.id))).toEqual(
      rows.map((r) => r.id),
    )

    stream.end()
    await run
  })

  it('gives each page of the initial sync its newest row as the cursor, and the last page the watermark', async () => {
    const rows = Array.from({ length: INITIAL_PAGE_SIZE + 1 }, (_, i) =>
      makeRow({ syncedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)) }),
    )
    for (const row of rows) {
      store.seed(row)
    }
    store.watermarkAt = new Date('2026-03-01T00:00:00.000Z')

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)

    expect(stream.sent.map((m) => m.cursor)).toEqual([
      rows[INITIAL_PAGE_SIZE - 1]!.syncedAt,
      store.watermarkAt,
    ])

    stream.end()
    await run
  })

  it('never gives a cursor past the watermark, since a transaction running before the snapshot may still commit rows stamped before its newest row', async () => {
    const rows = Array.from({ length: INITIAL_PAGE_SIZE + 1 }, (_, i) =>
      makeRow({ syncedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)) }),
    )
    for (const row of rows) {
      store.seed(row)
    }
    store.watermarkAt = rows[10]!.syncedAt as Date

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)

    expect(stream.sent.map((m) => m.cursor)).toEqual([
      store.watermarkAt,
      store.watermarkAt,
    ])

    stream.end()
    await run
  })

  it('sends a watermark after a live change, as the cursor of every table', async () => {
    store.watermarkAt = new Date('2026-03-01T00:00:00.000Z')
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)
    const row = makeRow()
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    const watermark = new Date('2026-03-02T00:00:00.000Z')
    await events.emitWatermark(watermark)

    expect(stream.sent.at(-1)).toEqual({ rows: [], cursor: watermark })

    stream.end()
    await run
  })

  it('sends no watermark while it sent nothing since its last cursor', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)

    await events.emitWatermark(new Date())

    expect(watermarks()).toEqual([])

    stream.end()
    await run
  })

  it('sends a watermark after acknowledging a batch, since the client receives none of its own rows', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const row = makeRow()
    events.watermarkAt = new Date('2027-01-01T00:00:00.000Z')

    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-watermark',
      ),
    )

    expect(stream.sent.at(-1)).toEqual({
      rows: [],
      cursor: events.watermarkAt,
    })

    stream.end()
    await run
  })

  it.each([
    ['cursors that are not JSON', { cursors: 'yesterday' }],
    [
      'a cursor that is not a date',
      { cursors: '{"account-test":"yesterday"}' },
    ],
    [
      'a cursor of a table outside its domain type',
      { cursors: '{"records":"2026-01-01T00:00:00.000Z"}' },
    ],
    [
      'deleted rows of a table outside its domain type',
      { withDeleted: ['records'] },
    ],
  ])(
    'refuses a handshake with %s as an invalid argument',
    async (_, fields) => {
      await expect(
        runSyncStream(
          domainWith(),
          CALLER,
          { ...handshake, ...fields },
          stream,
          deps,
        ),
      ).rejects.toThrow(InvalidRowError)

      expect(stream.sent).toEqual([
        {
          rows: [],
          error: expect.objectContaining({ code: 'invalid_argument' }),
        },
      ])
    },
  )

  it('ends the stream as an invalid argument when a batch writes to a table outside its domain type', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const row = makeRow()

    await stream.push({
      batch: 'outside',
      segments: [
        {
          table: TABLE,
          rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        },
        { table: 'records', rows: [] },
      ],
    })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
  })

  it('acknowledges a batch once its rows are stored', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-2',
      ),
    )

    expect(stream.sent.some((m) => m.ack === 'batch-2')).toBe(true)
    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('acknowledges a batch even when it drops every row', async () => {
    const foreign = makeRow({ walletId: OTHER_DOMAIN })
    store.seed(foreign)

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    await stream.push(
      batch([{ id: foreign.id, opTime: new Date().toISOString() }], 'batch-3'),
    )

    expect(stream.sent.some((m) => m.ack === 'batch-3')).toBe(true)
    expect(store.get(foreign.id as string)).toMatchObject({
      walletId: OTHER_DOMAIN,
    })

    stream.end()
    await run
  })

  it('does not acknowledge rows sent without a batch id', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(
      batch([{ ...row, opTime: (row.opTime as Date).toISOString() }]),
    )

    expect(store.get(row.id as string)).toBeDefined()
    expect(stream.sent.some((m) => m.ack !== undefined)).toBe(false)

    stream.end()
    await run
  })

  it('refuses the connection as permission denied when the user cannot access the domain', async () => {
    await expect(
      runSyncStream(
        domainWith({ canAccess: async () => false }),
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

  it('ends the stream as unavailable when a rotation starts before a live push', async () => {
    let locked = false
    const run = runSyncStream(
      domainWith({
        canAccess: async () => {
          if (locked) {
            throw new SyncRefusalError({
              code: 'unavailable',
              message: 'locked',
              detail: LEASE,
            })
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

    await expect(run).rejects.toThrow(SyncRefusalError)
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error).toMatchObject({
      code: 'unavailable',
      detail: LEASE,
    })
  })

  it('refuses a batch with a row missing its id as invalid', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const row = makeRow()
    await stream.push(
      batch(
        [
          { ...row, opTime: (row.opTime as Date).toISOString() },
          { payload: 'No id', opTime: (row.opTime as Date).toISOString() },
        ],
        'batch-7',
      ),
    )

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.some((m) => m.ack === 'batch-7')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
  })

  it.each([
    ['no opTime', { opTime: undefined }, 'invalid_argument'],
    ['a date that does not parse', { opTime: 'yesterday' }, 'invalid_argument'],
    [
      'a deleted flag that is not a boolean',
      { deleted: 'f' },
      'invalid_argument',
    ],
    [
      'a date too far in the future',
      {
        opTime: DateTime.utc()
          .plus(MAX_CLOCK_SKEW)
          .plus({ minutes: 1 })
          .toJSDate()
          .toISOString(),
      },
      'out_of_range',
    ],
  ])(
    'acknowledges a batch with a row with %s refused, stores the others and stays open',
    async (_, fields, code) => {
      const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
      const accepted: Row = { ...makeRow(), opTime: new Date().toISOString() }
      const refused: Row = {
        ...makeRow(),
        opTime: new Date().toISOString(),
        ...fields,
      }

      await stream.push(batch([accepted, refused], 'batch-8'))

      const ack = await stream.until((m) => m.ack === 'batch-8')
      expect(ack.refused).toEqual([
        {
          table: TABLE,
          id: refused.id,
          error: expect.objectContaining({ code }),
        },
      ])
      expect(store.get(accepted.id as string)).toBeDefined()
      expect(store.get(refused.id as string)).toBeUndefined()
      expect(stream.closed).toBe(false)

      stream.end()
      await run
    },
  )

  it('accepts a row dated ahead by the allowed clock skew', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(
      batch([
        {
          ...row,
          opTime: new Date(Date.now() + MAX_CLOCK_SKEW).toISOString(),
        },
      ]),
    )
    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('stores a new row', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(
      batch([{ ...row, opTime: (row.opTime as Date).toISOString() }]),
    )

    expect(store.get(row.id as string)).toMatchObject({
      payload: 'Groceries',
      walletId: DOMAIN,
    })

    stream.end()
    await run
  })

  it('pushes a change written elsewhere to the connected client', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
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

  it('pushes live changes after the initial rows, one at a time in the order they arrived', async () => {
    // the fakes only wait on promises. once the next macrotask runs, every push that could run has run
    const settled = () => new Promise((resolve) => setImmediate(resolve))
    const rows = ['First', 'Second', 'Third'].map((payload) =>
      makeRow({ payload }),
    )
    const [, second] = rows
    for (const row of rows) {
      store.seed(row)
    }
    let selected!: (rows: Row[]) => void
    store.selectInitial = () => new Promise((resolve) => (selected = resolve))
    const lookup = store.selectByIdsInDomain.bind(store)
    let secondLookedUp!: () => void
    store.selectByIdsInDomain = async (config, domainId, ids) => {
      if (ids.includes(second!.id as string)) {
        await new Promise<void>((resolve) => (secondLookedUp = resolve))
      }
      return lookup(config, domainId, ids)
    }
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await events.listening

    const emitted = Promise.all(
      rows.map((row) =>
        events.emit({
          ids: [row.id as string],
          action: 'INSERT',
          timestamp: new Date().toISOString(),
        }),
      ),
    )
    await settled()
    expect(stream.sent).toEqual([])

    selected([])
    await settled()
    expect(pushed().map((msg) => msg.rows[0]!.payload)).toEqual(['First'])

    secondLookedUp()
    await emitted
    expect(
      stream.sent.map((msg) =>
        msg.initial ? 'initial' : msg.rows[0]!.payload,
      ),
    ).toEqual(['initial', 'First', 'Second', 'Third'])

    stream.end()
    await run
  })

  it('ends the stream as permission denied when access is lost before a live push', async () => {
    let access = true
    const run = runSyncStream(
      domainWith({ canAccess: async () => access }),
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
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await events.listening

    callerError = new SessionEndedError('ended')
    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-10',
      ),
    )

    await expect(run).rejects.toThrow(callerError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('unauthenticated')
  })

  it('ends the stream as failed_precondition when an inactive account uploads a batch', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await events.listening

    writerError = new AccountInactiveError('inactive')
    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-10',
      ),
    )

    await expect(run).rejects.toThrow(writerError)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.at(-1)?.error?.code).toBe('failed_precondition')
  })

  it('refuses to open the stream of a suspended account, marked as suspended so the client stops reconnecting', async () => {
    callerError = new AccountSuspendedError('suspended')
    store.seed(makeRow())

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    await expect(run).rejects.toThrow(callerError)
    expect(stream.sent.flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error).toMatchObject({
      code: 'failed_precondition',
      detail: ACCOUNT_SUSPENDED,
    })
  })

  it("ends the stream as resource_exhausted with the owner's id when a batch would take the owner over their limit", async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await events.listening

    storageLimit = 0
    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-storage',
      ),
    )

    await expect(run).rejects.toBeInstanceOf(StorageFullError)
    expect(stream.sent.at(-1)?.error).toMatchObject({
      code: 'resource_exhausted',
      detail: OWNER,
    })
  })

  it('ends the stream as unauthenticated when the session ended before a live push', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await events.listening

    callerError = new SessionEndedError('ended')
    const row = makeRow()
    store.seed(row)
    await events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow(callerError)
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('unauthenticated')
  })

  it('sends the initial rows and live pushes to an inactive account', async () => {
    writerError = new AccountInactiveError('inactive')
    const initial = makeRow()
    store.seed(initial)
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    await stream.until((m) => m.initial === true)

    const live = makeRow()
    store.seed(live)
    await events.emit({
      ids: [live.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    stream.end()
    await run
    expect(stream.sent.flatMap((m) => m.rows.map((r) => r.id))).toEqual([
      initial.id,
      live.id,
    ])
  })

  it('pushes an uploaded row to the other clients of its domain, but not back to its uploader', async () => {
    const other = new TestStream()
    const runs = [
      runSyncStream(domainWith(), CALLER, handshake, stream, deps),
      runSyncStream(domainWith(), CALLER, handshake, other, deps),
    ]
    await Promise.all([
      stream.until((m) => m.initial === true),
      other.until((m) => m.initial === true),
    ])

    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-own',
      ),
    )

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

  it('sends a large message deflated to a client that asks for it', async () => {
    const rows = Array.from({ length: 20 }, () => makeRow())
    for (const row of rows) {
      store.seed(row)
    }
    handshake.deflate = true

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const sent = await stream.until((m) => m.deflated !== undefined)

    expect(sent.rows).toEqual([])
    const inflated = JSON.parse(
      inflateRawSync(Buffer.from(sent.deflated!, 'base64')).toString(),
    )
    expect(inflated).toMatchObject({ table: TABLE, initial: true })
    expect(inflated.rows.map((r: Row) => r.id).sort()).toEqual(
      rows.map((r) => r.id).sort(),
    )

    stream.end()
    await run
  })

  it('sends every message as it is to a client that does not ask for deflated ones', async () => {
    for (let i = 0; i < 20; i++) {
      store.seed(makeRow())
    }

    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const initial = await stream.until((m) => m.initial === true)

    expect(initial.rows).toHaveLength(20)
    expect(stream.sent.every((m) => m.deflated === undefined)).toBe(true)

    stream.end()
    await run
  })

  it('stores a deflated batch', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
    const row = makeRow()

    await stream.push({
      segments: [],
      deflated: deflateRawSync(
        JSON.stringify(
          batch(
            [{ ...row, opTime: (row.opTime as Date).toISOString() }],
            'deflated',
          ),
        ),
      ).toString('base64'),
    })

    expect(stream.sent.some((m) => m.ack === 'deflated')).toBe(true)
    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('ends the stream as an invalid argument when a deflated batch inflates past the size of a message', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    await stream.push({
      segments: [],
      deflated: deflateRawSync(Buffer.alloc(MAX_MESSAGE_SIZE + 1)).toString(
        'base64',
      ),
    })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
  })

  it('stores an incoming date string as a date', async () => {
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(batch([{ ...row, opTime: '2026-01-03T00:00:00.000Z' }]))

    expect(store.get(row.id as string)?.opTime).toEqual(
      new Date('2026-01-03T00:00:00.000Z'),
    )

    stream.end()
    await run
  })

  it('ends the stream with a generic internal error when storing fails', async () => {
    store.upsert = async () => {
      throw new Error('database unavailable')
    }
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    await stream.push(
      batch(
        [{ ...row, opTime: (row.opTime as Date).toISOString() }],
        'batch-4',
      ),
    )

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
    const run = runSyncStream(domainWith(), CALLER, handshake, stream, deps)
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

  it('ends without a failure when the client leaves before the initial rows are sent', async () => {
    stream.end()

    await runSyncStream(domainWith(), CALLER, handshake, stream, deps)

    expect(stream.sent).toEqual([])
    expect(events.hasListeners()).toBe(false)
  })
})
