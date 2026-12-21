import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOOT_REPORT, FLUSH_REPORT, type FlushState } from './flush'

// Node has no localStorage. Its items survive a module reload, like a page reload's
const storage = vi.hoisted(() => {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  })
  return items
})

vi.mock('@electric-sql/pglite/worker', () => ({
  PGliteWorker: {
    create: async () => ({ onLeaderChange() {}, close: async () => {} }),
  },
}))

/**
 * Every database worker the page created
 */
let workers: FakeWorker[]

class FakeWorker {
  listeners: ((event: MessageEvent) => void)[] = []
  constructor() {
    workers.push(this)
  }
  addEventListener(_type: string, listener: (event: MessageEvent) => void) {
    this.listeners.push(listener)
  }
  removeEventListener() {}
  postMessage() {}
  /**
   * Tell the page the worker starts loading the database, as the leader tab's worker does
   */
  boot() {
    this.send({ type: BOOT_REPORT })
  }
  /**
   * Send a flush report to the page, as the worker does after a flush
   */
  report(state: FlushState) {
    this.send({ type: FLUSH_REPORT, ...state })
  }
  send(data: unknown) {
    const event = { target: this, data }
    for (const listener of this.listeners) {
      listener(event as unknown as MessageEvent)
    }
  }
}
vi.stubGlobal('Worker', FakeWorker)

/**
 * Make the renderer 32-bit: V8 refuses a resizable ArrayBuffer of 2 GB or more there
 */
function on32BitRenderer() {
  vi.stubGlobal(
    'ArrayBuffer',
    class extends ArrayBuffer {
      constructor(length: number, options?: { maxByteLength?: number }) {
        if (options?.maxByteLength !== undefined) {
          throw new RangeError('Invalid array buffer max length')
        }
        super(length)
      }
    },
  )
}

/**
 * Load the page: a fresh copy of the database modules, which opens the database on import
 */
async function load() {
  vi.resetModules()
  const database = await import('./database')
  const support = await import('./support')
  return { database, support }
}

/**
 * Let the open in progress run as far as it can
 */
async function settle() {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve()
  }
}

beforeEach(() => {
  workers = []
  storage.clear()
})

afterEach(() => {
  vi.stubGlobal('ArrayBuffer', ArrayBuffer)
})

const ArrayBuffer = globalThis.ArrayBuffer

describe('opening the local database', () => {
  it('opens at once on a 64-bit renderer, without asking', async () => {
    const { database, support } = await load()
    await database.whenDatabaseReady()
    expect(support.unsupported.value).toBeUndefined()
    expect(workers).toHaveLength(1)
  })

  it('warns on a 32-bit renderer and starts no database until the user tries anyway', async () => {
    on32BitRenderer()
    const { database, support } = await load()
    await settle()
    expect(support.unsupported.value).toBe('warning')
    expect(workers).toHaveLength(0)

    support.tryOpening()
    await database.whenDatabaseReady()
    expect(support.unsupported.value).toBeUndefined()
    expect(workers).toHaveLength(1)
  })

  it('says the device is not supported when the last boot on a 32-bit renderer never finished writing to disk', async () => {
    on32BitRenderer()
    const first = await load()
    first.support.tryOpening()
    await first.database.whenDatabaseReady()
    workers[0]!.boot()

    // the renderer crashed before the first flush, and the page loads again
    workers = []
    const { database, support } = await load()
    await settle()
    expect(support.unsupported.value).toBe('crashed')
    expect(workers).toHaveLength(0)

    support.tryOpening()
    await database.whenDatabaseReady()
    expect(workers).toHaveLength(1)
  })

  it('opens without asking on a 32-bit renderer that finished a boot before', async () => {
    on32BitRenderer()
    const first = await load()
    first.support.tryOpening()
    await first.database.whenDatabaseReady()
    workers[0]!.boot()
    workers[0]!.report({ unflushed: true, failures: 0 })
    workers[0]!.report({ unflushed: false, failures: 0 })

    workers = []
    const { database, support } = await load()
    await database.whenDatabaseReady()
    expect(support.unsupported.value).toBeUndefined()
    expect(workers).toHaveLength(1)
  })

  it('counts a boot whose flush gave up as unfinished', async () => {
    on32BitRenderer()
    const first = await load()
    first.support.tryOpening()
    await first.database.whenDatabaseReady()
    workers[0]!.boot()
    workers[0]!.report({ unflushed: true, failures: 1 })

    const { support } = await load()
    await settle()
    expect(support.unsupported.value).toBe('crashed')
  })

  it('says the device is not supported when a 32-bit renderer that booted before crashed during a later boot', async () => {
    on32BitRenderer()
    const first = await load()
    first.support.tryOpening()
    await first.database.whenDatabaseReady()
    workers[0]!.boot()
    workers[0]!.report({ unflushed: false, failures: 0 })
    // the next boot crashes before its first flush
    await (await load()).database.whenDatabaseReady()
    workers[1]!.boot()

    const { support } = await load()
    await settle()
    expect(support.unsupported.value).toBe('crashed')
  })

  it('asks once per page, so reopening after the page was frozen needs no second answer', async () => {
    on32BitRenderer()
    const { database, support } = await load()
    support.tryOpening()
    await database.whenDatabaseReady()

    await database.closeDatabase()
    await database.openDatabase()
    expect(support.unsupported.value).toBeUndefined()
    expect(workers).toHaveLength(2)
  })

  it('starts no database when the page is frozen and restored while the user has not answered', async () => {
    on32BitRenderer()
    const { database, support } = await load()
    await settle()
    await database.closeDatabase()
    const reopened = database.openDatabase()
    await settle()
    expect(workers).toHaveLength(0)

    support.tryOpening()
    await reopened
    await database.whenDatabaseReady()
    expect(workers).toHaveLength(1)
  })

  it('leaves no unfinished boot behind in a tab that never loaded the database itself', async () => {
    on32BitRenderer()
    const leader = await load()
    leader.support.tryOpening()
    await leader.database.whenDatabaseReady()
    workers[0]!.boot()
    workers[0]!.report({ unflushed: false, failures: 0 })
    // a second tab joins the leader, and its worker loads nothing
    await (await load()).database.whenDatabaseReady()

    const { support } = await load()
    await settle()
    expect(support.unsupported.value).toBeUndefined()
  })

  it('says the device is not supported when the boot after the page was restored never finished', async () => {
    on32BitRenderer()
    const { database, support } = await load()
    support.tryOpening()
    await database.whenDatabaseReady()
    workers[0]!.boot()
    workers[0]!.report({ unflushed: false, failures: 0 })

    await database.closeDatabase()
    await database.openDatabase()
    workers[1]!.boot()

    const next = await load()
    await settle()
    expect(next.support.unsupported.value).toBe('crashed')
  })
})
