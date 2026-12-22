import { and, asc, eq, gt, inArray } from 'drizzle-orm'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { effectScope, nextTick, ref, watch, type WatchSource } from 'vue'
import * as schema from './schema'
import { createTestDatabase, type TestDatabase } from './testing'

// the worker connection is the in-memory test database, created before database.ts opens it
const worker = vi.hoisted(() => ({ pg: undefined as unknown }))
vi.mock('@electric-sql/pglite/worker', () => ({
  PGliteWorker: { create: async () => worker.pg },
}))
vi.stubGlobal(
  'Worker',
  class {
    addEventListener() {}
    removeEventListener() {}
    postMessage() {}
  },
)
// Node has no localStorage, which the open reads to know whether the last boot crashed
const storage = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
})
// the page going idle is up to each test
const idleCallbacks: (() => void)[] = []
vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
  idleCallbacks.push(callback)
})

const WALLET_ID = '00000000-0000-4000-8000-000000000001'

let test: TestDatabase
let database: typeof import('./database')

/**
 * Every message sent with `exec`, and its outcome
 */
let sent: { sql: string; done: Promise<unknown> }[]
/**
 * Resolves the next time a live query is built
 */
let nextBuild: Promise<void>
let announceBuild: () => void
/**
 * Holds the next build until it is released
 */
let hold: { released: Promise<void> } | undefined
/**
 * Returns true for the messages to fail
 */
let failing: ((sql: string) => boolean) | undefined

beforeAll(async () => {
  test = await createTestDatabase()
  const exec = test.pg.exec.bind(test.pg)
  test.pg.exec = (async (query: string, options?: object) => {
    const built = query.includes('CREATE TEMP VIEW')
    const held = built ? hold : undefined
    if (built) {
      hold = undefined
      announceBuild()
    }
    const done = (async () => {
      await held?.released
      if (failing?.(query)) {
        throw new Error('Failed on purpose')
      }
      return exec(query, options)
    })()
    sent.push({ sql: query, done: done.catch(() => {}) })
    return done
  }) as typeof exec
  worker.pg = Object.assign(test.pg, { onLeaderChange() {} })
  database = await import('./database')
  await database.whenDatabaseReady()
})

afterAll(async () => {
  await test.close()
})

beforeEach(() => {
  sent = []
  hold = undefined
  failing = undefined
  nextBuild = new Promise((resolve) => (announceBuild = resolve))
})

function holdNextBuild() {
  let release!: () => void
  hold = { released: new Promise<void>((resolve) => (release = resolve)) }
  return release
}

/**
 * Wait for the next live query to be built, and prepare to wait for the one after it
 */
async function buildAsked() {
  await nextBuild
  nextBuild = new Promise((resolve) => (announceBuild = resolve))
}

function builds() {
  return sent.filter((message) => message.sql.includes('CREATE TEMP VIEW'))
    .length
}

function until(source: WatchSource<boolean>): Promise<void> {
  return new Promise((resolve) => {
    const stop = watch(
      source,
      (value) => {
        if (value) {
          queueMicrotask(() => stop())
          resolve()
        }
      },
      { immediate: true },
    )
  })
}

async function addLabels(...names: string[]) {
  return test.db
    .insert(schema.labels)
    .values(
      names.map((name) => ({
        walletId: WALLET_ID,
        name,
        color: 'red',
        created: new Date(),
      })),
    )
    .returning()
}

/**
 * Follow the labels named `name`
 */
function labelsNamed(name: () => string) {
  const scope = effectScope()
  const query = scope.run(() =>
    database.liveIncrementalQuery(
      () =>
        test.db
          .select({ id: schema.labels.id, name: schema.labels.name })
          .from(schema.labels)
          .where(eq(schema.labels.name, name())),
      schema.labels.id,
    ),
  )!
  return { ...query, scope }
}

function names(rows: { name: string }[] | undefined) {
  return rows?.map((row) => row.name)
}

async function liveViews() {
  const { rows } = await test.pg.query<{ count: number }>(
    `SELECT count(*)::int FROM pg_class WHERE relkind = 'v' AND relname LIKE 'nt1\\_live\\_%'`,
  )
  return rows[0]!.count
}

describe('liveIncrementalQuery', () => {
  it('follows rows as they are inserted, changed, deleted and reordered, in the order of the query', async () => {
    const walletId = '00000000-0000-4000-8000-000000000002'
    const select = () =>
      test.db
        .select({ id: schema.labels.id, name: schema.labels.name })
        .from(schema.labels)
        .where(eq(schema.labels.walletId, walletId))
        .orderBy(asc(schema.labels.name))
    const scope = effectScope()
    const labels = scope.run(() =>
      database.liveIncrementalQuery(select(), schema.labels.id),
    )!
    const matches = async () => {
      const expected = names(await select())
      await until(
        () =>
          JSON.stringify(names(labels.rows.value)) === JSON.stringify(expected),
      )
    }
    const insert = (name: string) =>
      test.db
        .insert(schema.labels)
        .values({ walletId, name, color: 'red', created: new Date() })
        .returning()
    await matches()

    const [c] = await insert('c')
    await insert('a')
    await matches()
    await insert('b')
    await matches()
    await test.db
      .update(schema.labels)
      .set({ name: 'd' })
      .where(eq(schema.labels.id, c!.id))
    await matches()
    await test.db
      .update(schema.labels)
      .set({ name: '0' })
      .where(eq(schema.labels.id, c!.id))
    await matches()
    await test.db.delete(schema.labels).where(eq(schema.labels.id, c!.id))
    await matches()
    expect(names(labels.rows.value)).toEqual(['a', 'b'])
    scope.stop()
  })

  it('reads quotes, backslashes, booleans, dates and lists in a query the same as the database does', async () => {
    await addLabels("it's", 'back\\slash', 'plain')
    const select = () =>
      test.db
        .select({ id: schema.labels.id, name: schema.labels.name })
        .from(schema.labels)
        .where(
          and(
            inArray(schema.labels.name, ["it's", 'back\\slash', 'missing']),
            eq(schema.labels.deleted, false),
            gt(schema.labels.created, new Date(0)),
          ),
        )
        .orderBy(asc(schema.labels.name))
    const scope = effectScope()
    const labels = scope.run(() =>
      database.liveIncrementalQuery(select(), schema.labels.id),
    )!

    await until(() => labels.rows.value !== undefined)
    expect(names(labels.rows.value)).toEqual(names(await select()))
    expect(names(labels.rows.value)).toEqual(['back\\slash', "it's"])
    scope.stop()
  })

  it('returns binary columns as bytes', async () => {
    const idKey = new Uint8Array([0, 1, 254, 255])
    const [wallet] = await test.db
      .insert(schema.wallets)
      .values({
        name: 'Bytes',
        currency: 'CHF',
        decimals: 2,
        idKey,
        created: new Date(),
      })
      .returning()
    const scope = effectScope()
    const wallets = scope.run(() =>
      database.liveIncrementalQuery(
        test.db
          .select()
          .from(schema.wallets)
          .where(eq(schema.wallets.id, wallet!.id)),
        schema.wallets.id,
      ),
    )!

    await until(() => wallets.rows.value !== undefined)
    expect(wallets.rows.value?.[0]?.idKey).toEqual(idKey)
    scope.stop()
  })

  it('shares one build between identical queries', async () => {
    await addLabels('shared')
    const first = labelsNamed(() => 'shared')
    const second = labelsNamed(() => 'shared')

    await until(
      () => first.rows.value !== undefined && second.rows.value !== undefined,
    )
    expect(names(second.rows.value)).toEqual(['shared'])
    expect(builds()).toBe(1)
    first.scope.stop()
    second.scope.stop()
  })

  it('answers a query used again without building it again, with the rows written while it was unused', async () => {
    await addLabels('again')
    const first = labelsNamed(() => 'again')
    await until(() => first.rows.value !== undefined)
    first.scope.stop()
    await addLabels('again')

    const second = labelsNamed(() => 'again')
    expect(second.rows.value).toBeUndefined()
    await until(() => second.rows.value !== undefined)
    expect(names(second.rows.value)).toEqual(['again', 'again'])
    expect(builds()).toBe(1)
    second.scope.stop()
  })

  it('sends nothing when its getter runs again and gives the same query', async () => {
    await addLabels('same')
    const unrelated = ref(0)
    const labels = labelsNamed(() => (unrelated.value, 'same'))
    await until(() => labels.rows.value !== undefined)
    const before = sent.length

    unrelated.value += 1
    await nextTick()
    expect(labels.pending.value).toBe(false)
    expect(names(labels.rows.value)).toEqual(['same'])
    expect(sent).toHaveLength(before)
    labels.scope.stop()
  })

  it('stops waiting when a query used again fails to catch up', async () => {
    const first = labelsNamed(() => 'catch up')
    await until(() => first.rows.value !== undefined)
    first.scope.stop()
    failing = (query) => query.trimStart().startsWith('WITH curr')

    const second = labelsNamed(() => 'catch up')
    await until(() => !second.pending.value)
    expect(second.rows.value).toBeUndefined()
    second.scope.stop()
  })

  it('runs nothing for an unused query when its tables change', async () => {
    const unused = labelsNamed(() => 'unused')
    await until(() => unused.rows.value !== undefined)
    unused.scope.stop()
    const used = labelsNamed(() => 'used')
    await until(() => used.rows.value !== undefined)
    const before = sent.length

    await addLabels('used', 'unused')
    await until(() => used.rows.value?.length === 1)
    expect(sent.slice(before)).toHaveLength(1)
    used.scope.stop()
  })

  it('drops the unused queries past the most recent ones it keeps, once the page is idle', async () => {
    const kept = database.UNUSED_LIVE_QUERIES
    for (let i = 0; i <= kept; i++) {
      const labels = labelsNamed(() => `kept ${i}`)
      await until(() => labels.rows.value !== undefined)
      labels.scope.stop()
    }
    expect(await liveViews()).toBeGreaterThan(kept)

    for (const callback of idleCallbacks.splice(0)) {
      callback()
    }
    await Promise.all(sent.map((message) => message.done))
    expect(await liveViews()).toBe(kept)
    const built = builds()
    const newest = labelsNamed(() => `kept ${kept}`)
    await until(() => newest.rows.value !== undefined)
    expect(builds()).toBe(built)
    const oldest = labelsNamed(() => 'kept 0')
    await until(() => oldest.rows.value !== undefined)
    expect(builds()).toBe(built + 1)
    newest.scope.stop()
    oldest.scope.stop()
  })

  it('leaves nothing behind when a query fails after its view was created', async () => {
    const views = await liveViews()
    const scope = effectScope()
    const failing = scope.run(() =>
      database.liveIncrementalQuery(
        test.db.select({ name: schema.labels.name }).from(schema.labels),
        schema.labels.id,
      ),
    )!

    await until(() => !failing.pending.value)
    expect(failing.rows.value).toBeUndefined()
    expect(await liveViews()).toBe(views)
    scope.stop()
  })

  it('shows only the newest rows when the query changes while one is still being built', async () => {
    await addLabels('a', 'd')
    const release = holdNextBuild()
    const name = ref('a')
    const labels = labelsNamed(() => name.value)
    const shown: unknown[] = []
    watch(labels.rows, (rows) => shown.push(names(rows)))
    await buildAsked()
    for (const next of ['b', 'c', 'd']) {
      name.value = next
      await nextTick()
    }
    release()

    await until(() => !labels.pending.value)
    expect(names(labels.rows.value)).toEqual(['d'])
    expect(shown).toEqual([['d']])
    labels.scope.stop()
  })

  it('builds again at once when the leader changes while a query is still being built', async () => {
    await addLabels('leader')
    const release = holdNextBuild()
    const labels = labelsNamed(() => 'leader')
    await buildAsked()
    database.leaderEpoch.value += 1

    await until(() => !labels.pending.value)
    expect(names(labels.rows.value)).toEqual(['leader'])
    labels.scope.stop()
    release()
  })
})
