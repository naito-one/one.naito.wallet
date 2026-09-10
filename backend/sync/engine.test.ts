import { beforeEach, describe, expect, it } from 'vitest'
import { account } from '../db/schema'
import {
  runSyncStream,
  SyncDeps,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
  SyncStream,
} from './engine'
import { defineSyncTable } from './registry'
import {
  Changes,
  InitialSyncFilter,
  Row,
  SyncEvents,
  SyncStore,
  SyncTableConfig,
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
 */
class FakeSyncStore implements SyncStore {
  private rows = new Map<string, Row>()

  constructor(
    private idKey: string,
    private domainKey: string,
    private opTimeKey: string,
    private deletedKey: string,
  ) {}

  seed(row: Row) {
    this.rows.set(row[this.idKey] as string, { ...row })
  }

  get(id: string): Row | undefined {
    return this.rows.get(id)
  }

  async selectInitial(
    domainId: string,
    filter: InitialSyncFilter,
  ): Promise<Row[]> {
    return [...this.rows.values()].filter((r) => {
      if (r[this.domainKey] !== domainId) return false
      return filter.since
        ? (r[this.opTimeKey] as Date) >= filter.since
        : !r[this.deletedKey]
    })
  }

  async selectByIdsInDomain(domainId: string, ids: string[]): Promise<Row[]> {
    const idSet = new Set(ids)
    return [...this.rows.values()].filter(
      (r) =>
        idSet.has(r[this.idKey] as string) && r[this.domainKey] === domainId,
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
          idSet.has(r[this.idKey] as string) && r[this.domainKey] !== domainId,
      )
      .map((r) => r[this.idKey] as string)
  }

  async upsert(rows: Row[]): Promise<void> {
    for (const row of rows) {
      const id = row[this.idKey] as string
      const existing = this.rows.get(id)
      if (
        existing &&
        (existing[this.opTimeKey] as Date) >= (row[this.opTimeKey] as Date)
      ) {
        continue // mirror the `replace_if_newer` trigger and silently ignore stale writes
      }
      this.rows.set(id, { ...row })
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
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

/**
 * A standalone registration against the real `account` schema, so that column resolution is exercised for real
 *
 * Registered under a different name, and without importing `sync/tables/account.ts`, which would pull in the real database module
 */
const testAccountTable: SyncTableConfig = defineSyncTable({
  name: 'account-test',
  table: account,
  columns: {
    id: account.id,
    opTime: account.opTime,
    deleted: account.deleted,
    domain: account.walletId,
  },
  canAccess: async () => true,
})

const DOMAIN = '11111111-1111-1111-1111-111111111111'
const OTHER_DOMAIN = '22222222-2222-2222-2222-222222222222'

function makeRow(overrides: Partial<Row> = {}): Row {
  return {
    id: crypto.randomUUID(),
    name: 'Groceries',
    description: null,
    color: '#ffffff',
    currency: 'CHF',
    startBalance: '0',
    startBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    created: new Date('2026-01-01T00:00:00.000Z'),
    walletId: DOMAIN,
    opTime: new Date('2026-01-01T00:00:00.000Z'),
    deleted: false,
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
    store = new FakeSyncStore('id', 'walletId', 'opTime', 'deleted')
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

  it('rejects the connection outright if the user lacks access to the domain', async () => {
    await expect(
      runSyncStream(
        configWith({ canAccess: async () => false }),
        'user-1',
        handshake,
        stream,
        deps,
      ),
    ).rejects.toThrow(/permission/i)
  })

  it('writes a newly created row to the store', async () => {
    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)

    const row = makeRow()
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)

    expect(store.get(row.id as string)).toMatchObject({
      name: 'Groceries',
      walletId: DOMAIN,
    })

    stream.end()
    await run
  })

  it('applies an update with a newer opTime, and ignores one with an older opTime', async () => {
    const existing = makeRow({
      name: 'Old name',
      opTime: new Date('2026-01-01T00:00:00.000Z'),
    })
    store.seed(existing)

    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)

    stream.push({
      rows: [
        {
          id: existing.id,
          name: 'New name',
          opTime: '2026-01-02T00:00:00.000Z',
        },
      ],
    })
    await waitFor(() => store.get(existing.id as string)?.name === 'New name')

    stream.push({
      rows: [
        {
          id: existing.id,
          name: 'Stale name',
          opTime: '2025-12-31T00:00:00.000Z',
        },
      ],
    })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(store.get(existing.id as string)?.name).toBe('New name')

    stream.end()
    await run
  })

  it('pushes a live change to the client while connected', async () => {
    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    const row = makeRow({ name: 'Added by another client' })
    store.seed(row) // simulates another connection having written this row
    events.emit({
      ids: [row.id as string],
      action: 'INSERT',
      timestamp: new Date().toISOString(),
    })

    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]!.rows[0]).toMatchObject({
      id: row.id,
      name: 'Added by another client',
    })

    stream.end()
    await run
  })

  it("suppresses an echo of the client's own write, but forwards later independent changes", async () => {
    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)
    await waitFor(() => events.hasListeners())

    const id = crypto.randomUUID()
    const opTime = '2026-01-05T00:00:00.000Z'
    stream.push({ rows: [{ ...makeRow({ id }), id, opTime }] })
    await waitFor(() => store.get(id) !== undefined)

    // simulate the trigger firing for this exact write — should be suppressed
    events.emit({ ids: [id], action: 'INSERT', timestamp: opTime })
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(stream.sent).toHaveLength(0)

    // a later, independent change to the same row must NOT be suppressed
    store.seed({
      ...store.get(id)!,
      name: 'Changed elsewhere',
      opTime: new Date('2026-01-06T00:00:00.000Z'),
    })
    events.emit({
      ids: [id],
      action: 'UPDATE',
      timestamp: '2026-01-06T00:00:00.000Z',
    })

    await waitFor(() => stream.sent.length > 0)
    expect(stream.sent[0]!.rows[0]).toMatchObject({
      id,
      name: 'Changed elsewhere',
    })

    stream.end()
    await run
  })

  it('rejects a write for a row that already exists in a different domain', async () => {
    const foreignRow = makeRow({
      id: 'shared-id',
      walletId: OTHER_DOMAIN,
      name: 'Not yours',
    })
    store.seed(foreignRow)

    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)

    stream.push({
      rows: [
        { id: 'shared-id', name: 'Hijacked', opTime: new Date().toISOString() },
      ],
    })
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(store.get('shared-id')).toMatchObject({
      name: 'Not yours',
      walletId: OTHER_DOMAIN,
    })

    stream.end()
    await run
  })

  it('ignores a client-supplied domain on a new row and stores it under the connected domain instead', async () => {
    const run = runSyncStream(configWith(), 'user-1', handshake, stream, deps)

    // no existing row with this id, so the client is claiming a domain for a brand-new row rather than hijacking an existing one
    const row = makeRow({ walletId: OTHER_DOMAIN, name: 'Sneaky' })
    stream.push({
      rows: [{ ...row, opTime: (row.opTime as Date).toISOString() }],
    })
    await waitFor(() => store.get(row.id as string) !== undefined)

    expect(store.get(row.id as string)).toMatchObject({
      walletId: DOMAIN,
      name: 'Sneaky',
    })

    stream.end()
    await run
  })
})
