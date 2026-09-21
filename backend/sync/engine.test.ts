import { beforeEach, describe, expect, it } from 'vitest'
import type { Executor } from '../db/database'
import { accounts } from '../db/schema'
import { delay } from '../lib/shared'
import {
  LAST_ONLINE_MARGIN,
  runSyncStream,
  SyncDeps,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
  SyncStream,
} from './engine'
import { defineSyncTable } from './registry'
import {
  Caller,
  Changes,
  InitialSyncFilter,
  InvalidRowError,
  Row,
  SyncEvents,
  SyncStore,
  SyncTableConfig,
  WalletLockedError,
  WalletNotFoundError,
} from './types'

/**
 * Tests the sync engine in isolation from real infrastructure: no Postgres, no LISTEN/NOTIFY, no Encore runtime
 *
 * `runSyncStream` takes its storage and change-notification dependencies as plain interfaces precisely so they can be swapped for the in-memory fakes below. The Postgres-backed implementations are never imported here
 */

// ---------------------------------------------------------------------------
// Test doubles
// ---------------------------------------------------------------------------

/**
 * An in-memory `SyncStore` mirroring the real one's last-write-wins contract
 *
 * Takes the same `SyncTableConfig` a registered table produces, and resolves id/domain/opTime/deleted the same way `createDrizzleSyncStore` does — off `config.keys` — rather than duplicating those key names by hand. A row's domain is still read off a plain property, so this only mirrors a table whose `domain` column lives on its own row; a table needing `joinDomain` to reach its domain isn't exercised by this fake
 */
class FakeSyncStore implements SyncStore {
  // the fake table configs below never read it
  readonly executor = {} as Executor
  private rows = new Map<string, Row>()
  private keys: SyncTableConfig['keys']

  constructor(config: SyncTableConfig) {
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

  async upsert(rows: Row[]): Promise<void> {
    for (const row of rows) {
      const id = row[this.keys.id] as string
      const existing = this.rows.get(id)
      if (
        existing &&
        (existing[this.keys.opTime] as Date) >= (row[this.keys.opTime] as Date)
      ) {
        continue // mirror the `replace_if_newer` trigger and silently ignore stale writes
      }
      // mirror the `stamp_synced_at` trigger
      this.rows.set(id, { ...row, [this.keys.syncedAt]: new Date() })
    }
  }
}

/**
 * An in-memory `SyncEvents`, where `emit` simulates a NOTIFY arriving with no database involved
 */
class FakeSyncEvents implements SyncEvents {
  private handlers = new Set<(payload: Changes) => void>()

  async ensureListening(): Promise<void> {}

  onChange(handler: (payload: Changes) => void): void {
    this.handlers.add(handler)
  }

  offChange(handler: (payload: Changes) => void): void {
    this.handlers.delete(handler)
  }

  hasListeners(): boolean {
    return this.handlers.size > 0
  }

  emit(payload: Changes): void {
    for (const handler of this.handlers) {
      handler(payload)
    }
  }
}

/**
 * A `SyncStream` a test can push incoming messages into and read sent messages from
 */
class TestStream implements SyncStream {
  readonly sent: SyncOutMessage[] = []
  private queue: SyncInMessage[] = []
  private waiting: ((result: IteratorResult<SyncInMessage>) => void) | null =
    null
  private ended = false

  async send(msg: SyncOutMessage): Promise<void> {
    this.sent.push(msg)
  }

  push(msg: SyncInMessage): void {
    if (this.waiting) {
      const resolve = this.waiting
      this.waiting = null
      resolve({ value: msg, done: false })
    } else {
      this.queue.push(msg)
    }
  }

  closed = false

  close(): void {
    this.closed = true
    this.end()
  }

  end(): void {
    this.ended = true
    if (this.waiting) {
      const resolve = this.waiting
      this.waiting = null
      resolve({ value: undefined as never, done: true })
    }
  }

  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage> {
    return {
      next: (): Promise<IteratorResult<SyncInMessage>> => {
        if (this.queue.length > 0) {
          return Promise.resolve({ value: this.queue.shift()!, done: false })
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
}

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 1000,
): Promise<void> {
  const start = Date.now()
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('timed out waiting for condition')
    }
    await delay(5)
  }
}

/**
 * A standalone registration against the real `accounts` schema, so that column resolution is exercised for real
 *
 * Registered without importing `sync/tables/accounts.ts`, which would pull in the real database module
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
  // no db access for this test, so we just say yes. the access restriction is table specific and not tested here
  canAccess: async () => true,
  canWrite: async () => true,
  async protect(domainId, row, oldRow) {
    // prevent the user from relocating to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  },
}) as unknown as SyncTableConfig

const DOMAIN = '11111111-1111-1111-1111-111111111111'
const OTHER_DOMAIN = '22222222-2222-2222-2222-222222222222'
const CALLER: Caller = { userId: 'user-1', sessionId: 'session-1' }

function makeRow(overrides: Partial<Row> = {}): Row {
  return {
    id: crypto.randomUUID(),
    walletId: DOMAIN,
    // opaque to the engine, so a readable marker stands in for ciphertext
    payload: 'Groceries',
    cipherSuite: 'test',
    opTime: new Date('2026-01-01T00:00:00.000Z'),
    deleted: false,
    syncedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('sync engine', () => {
  let store: FakeSyncStore
  let events: FakeSyncEvents
  let deps: SyncDeps
  let stream: TestStream
  let handshake: SyncHandshake

  beforeEach(() => {
    store = new FakeSyncStore(testAccountTable)
    events = new FakeSyncEvents()
    deps = { store, events }
    stream = new TestStream()
    handshake = { table: 'account-test', domainId: DOMAIN }
  })

  function configWith(
    overrides: Partial<SyncTableConfig> = {},
  ): SyncTableConfig {
    return { ...testAccountTable, ...overrides }
  }

  // live pushes only, leaving out the reply to the handshake and acknowledgements
  function pushed() {
    return stream.sent.filter((m) => !m.initial && m.ack === undefined)
  }

  it('answers the handshake even when there is nothing to send', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]).toEqual({ rows: [], initial: true })

    stream.end()
    await run
  })

  it('sends every row stored since lastOnline on reconnect, however old its opTime', async () => {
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

    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]!.rows.map((r) => r.id)).toEqual([late.id])

    stream.end()
    await run
  })

  it('reaches back before lastOnline, so a row committed around a disconnection is not missed by both syncs', async () => {
    const lastOnline = new Date('2026-02-15T00:00:00.000Z')
    // stamped just before the client went away, but only visible once its transaction committed just after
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

    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]!.rows.map((r) => r.id)).toEqual([straddling.id])

    stream.end()
    await run
  })

  it('acknowledges a batch once its rows are stored', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    stream.push({
      batch: 'batch-2',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => stream.sent.some((m) => m.ack === 'batch-2'))

    expect(store.get(row.id as string)).toBeDefined()

    stream.end()
    await run
  })

  it('acknowledges a batch even when every row in it was dropped', async () => {
    store.seed(makeRow({ id: 'shared-id', walletId: OTHER_DOMAIN }))

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    stream.push({
      batch: 'batch-3',
      rows: [{ id: 'shared-id', opTime: new Date().toISOString() }],
    })
    await waitFor(() => stream.sent.some((m) => m.ack === 'batch-3'))

    expect(store.get('shared-id')).toMatchObject({ walletId: OTHER_DOMAIN })

    stream.end()
    await run
  })

  it('sends no acknowledgement for a write without a batch', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)
    await delay(30)

    expect(stream.sent.some((m) => m.ack !== undefined)).toBe(false)

    stream.end()
    await run
  })

  it('rejects the connection outright if the user lacks access to the domain, telling the client why', async () => {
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

  it('tells the client when another session is rotating the wallet, or it no longer exists', async () => {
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

    const gone = new TestStream()
    await expect(
      runSyncStream(
        configWith({
          canAccess: async () => {
            throw new WalletNotFoundError('gone')
          },
        }),
        CALLER,
        handshake,
        gone,
        deps,
      ),
    ).rejects.toThrow(WalletNotFoundError)
    expect(gone.sent.at(-1)?.error?.code).toBe('not_found')
  })

  it('ends the stream instead of pushing a live change once a rotation starts, telling the client why', async () => {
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
    await waitFor(() => events.hasListeners())

    locked = true
    const row = makeRow({ payload: 'Sealed under the new key' })
    store.seed(row)
    events.emit({
      ids: [row.id as string],
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow(WalletLockedError)
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('unavailable')
  })

  it('still serves a user who may only read, but ends the stream when they write, telling the client why', async () => {
    const readable = makeRow()
    store.seed(readable)
    const run = runSyncStream(
      configWith({ canWrite: async () => false }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]!.rows.map((r) => r.id)).toEqual([readable.id])

    const row = makeRow()
    stream.push({
      batch: 'batch-5',
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })

    await expect(run).rejects.toThrow(/only read/)
    expect(store.get(row.id as string)).toBeUndefined()
    expect(stream.sent.some((m) => m.ack === 'batch-5')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
    expect(stream.closed).toBe(true)
  })

  it('refuses a batch from a user who may only read even when no row in it has an id', async () => {
    const run = runSyncStream(
      configWith({ canWrite: async () => false }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await waitFor(() => events.hasListeners())

    stream.push({ batch: 'batch-6', rows: [{ payload: 'No id' }] })

    await expect(run).rejects.toThrow(/only read/)
    expect(stream.sent.some((m) => m.ack === 'batch-6')).toBe(false)
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
  })

  it('refuses a row without an id as invalid, instead of dropping it', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    const row = makeRow()
    stream.push({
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

  it('writes a newly created row to the store', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)

    expect(store.get(row.id as string)).toMatchObject({
      payload: 'Groceries',
      walletId: DOMAIN,
    })

    stream.end()
    await run
  })

  it('applies an update with a newer opTime, and ignores one with an older opTime', async () => {
    const existing = makeRow({
      payload: 'Old name',
      opTime: new Date('2026-01-01T00:00:00.000Z'),
    })
    store.seed(existing)

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    stream.push({
      rows: [
        {
          id: existing.id,
          payload: 'New name',
          opTime: '2026-01-02T00:00:00.000Z',
        },
      ],
    })
    await waitFor(
      () => store.get(existing.id as string)?.payload === 'New name',
    )

    stream.push({
      rows: [
        {
          id: existing.id,
          payload: 'Stale name',
          opTime: '2025-12-31T00:00:00.000Z',
        },
      ],
    })
    await delay(50)
    expect(store.get(existing.id as string)?.payload).toBe('New name')

    stream.end()
    await run
  })

  it('pushes a live change to the client while connected', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    const row = makeRow({ payload: 'Added by another client' })
    store.seed(row) // simulates another connection having written this row
    events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await waitFor(() => pushed().length > 0)
    expect(pushed()[0]!.rows[0]).toMatchObject({
      id: row.id,
      payload: 'Added by another client',
    })

    stream.end()
    await run
  })

  it('ends the stream instead of pushing a live change once access to the domain is dropped, telling the client why', async () => {
    let access = true
    const run = runSyncStream(
      configWith({ canAccess: async () => access }),
      CALLER,
      handshake,
      stream,
      deps,
    )
    await waitFor(() => events.hasListeners())

    access = false
    const row = makeRow()
    store.seed(row)
    events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await expect(run).rejects.toThrow()
    expect(pushed().flatMap((m) => m.rows)).toEqual([])
    expect(stream.sent.at(-1)?.error?.code).toBe('permission_denied')
  })

  it("pushes the client's own write back to it, which the client ignores itself", async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    const row = makeRow()
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)
    events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await waitFor(() => pushed().length > 0)
    expect(pushed()[0]!.rows.map((r) => r.id)).toEqual([row.id])

    stream.end()
    await run
  })

  it('rejects a write for a row that already exists in a different domain', async () => {
    const foreignRow = makeRow({
      id: 'shared-id',
      walletId: OTHER_DOMAIN,
      payload: 'Not yours',
    })
    store.seed(foreignRow)

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    stream.push({
      rows: [
        {
          id: 'shared-id',
          payload: 'Hijacked',
          opTime: new Date().toISOString(),
        },
      ],
    })
    await delay(50)

    // payload would be "Hijacked" if row wasn't properly rejected
    expect(store.get('shared-id')).toMatchObject({
      payload: 'Not yours',
      walletId: OTHER_DOMAIN,
    })

    stream.end()
    await run
  })

  it('accepts a write to a row that is in this domain as well as another, like a wallet held by several users', async () => {
    const shared = makeRow({ payload: 'Old name' })
    store.seed(shared)
    store.selectIdsOutsideDomain = async () => [shared.id as string]

    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    stream.push({
      rows: [
        {
          id: shared.id,
          payload: 'New name',
          opTime: '2026-01-02T00:00:00.000Z',
        },
      ],
    })
    await waitFor(() => store.get(shared.id as string)?.payload === 'New name')

    stream.end()
    await run
  })

  it('calls the protect function before inserting a row', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    // the sneaky client is trying to create a row with an arbitrary domain that doesn't match the sync's domain
    // the protect function is defined in the test (above), and replaces the domain with the sync's domain. so all we are testing is that the protect function is in fact called
    // other integration tests with db access will confirm that each table's actual protection function works as expected
    const row = makeRow({ walletId: OTHER_DOMAIN, payload: 'Sneaky' })
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)

    // domain was silently fixed, protect was called
    expect(store.get(row.id as string)).toMatchObject({
      walletId: DOMAIN,
      payload: 'Sneaky',
    })

    stream.end()
    await run
  })

  it('parses incoming date strings into dates before storing', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    stream.push({ rows: [{ ...row, opTime: '2026-01-03T00:00:00.000Z' }] })
    await waitFor(() => store.get(row.id as string) !== undefined)

    expect(store.get(row.id as string)?.opTime).toEqual(
      new Date('2026-01-03T00:00:00.000Z'),
    )

    stream.end()
    await run
  })

  it('ends the stream with an error when an incoming date does not parse', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    stream.push({ rows: [{ ...makeRow(), opTime: 'yesterday' }] })

    await expect(run).rejects.toThrow(InvalidRowError)
    expect(stream.sent.at(-1)?.error?.code).toBe('invalid_argument')
    expect(stream.closed).toBe(true)
  })

  it('ends the stream with the error when a write fails', async () => {
    store.upsert = async () => {
      throw new Error('database unavailable')
    }
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)

    const row = makeRow()
    stream.push({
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

  it('closes the stream when a live push fails, so the client reconnects and catches up', async () => {
    const run = runSyncStream(configWith(), CALLER, handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    store.selectByIdsInDomain = async () => {
      throw new Error('database unavailable')
    }
    events.emit({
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
