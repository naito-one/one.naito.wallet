import { eq } from 'drizzle-orm'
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

const WALLET_ID = '00000000-0000-4000-8000-000000000001'

let test: TestDatabase
let database: typeof import('./database')

/**
 * Subscriptions the code asked for, with the name each one filters on
 */
let calls: { name: unknown; unsubscribed: Promise<void> }[]
/**
 * Resolves the next time a subscription is asked for
 */
let nextCall: Promise<void>
/**
 * Holds the next subscription until it is released
 */
let hold: { released: Promise<void>; release: () => void } | undefined

beforeAll(async () => {
  test = await createTestDatabase()
  const live = test.pg.live
  const incrementalQuery = live.incrementalQuery.bind(live)
  // liveIncrementalQuery passes the query, params, key and callback as separate arguments
  live.incrementalQuery = (async (
    query: string,
    params: unknown[],
    key: string,
    callback: Parameters<typeof incrementalQuery>[0]['callback'],
  ) => {
    let unsubscribed!: () => void
    calls.push({
      name: params[0],
      unsubscribed: new Promise((resolve) => (unsubscribed = resolve)),
    })
    const held = hold
    hold = undefined
    announceCall()
    await held?.released
    const subscription = await incrementalQuery(query, params, key, callback)
    return {
      ...subscription,
      async unsubscribe() {
        await subscription.unsubscribe()
        unsubscribed()
      },
    }
  }) as typeof incrementalQuery
  worker.pg = Object.assign(test.pg, { onLeaderChange() {} })
  database = await import('./database')
  await database.whenDatabaseReady()
  await test.db.insert(schema.labels).values(
    ['a', 'b', 'c', 'd'].map((name) => ({
      walletId: WALLET_ID,
      name,
      color: 'red',
      created: new Date(),
    })),
  )
})

afterAll(async () => {
  await test.close()
})

let announceCall: () => void

beforeEach(() => {
  calls = []
  hold = undefined
  nextCall = new Promise((resolve) => (announceCall = resolve))
})

function holdNextSubscription() {
  let release!: () => void
  const released = new Promise<void>((resolve) => (release = resolve))
  hold = { released, release }
  return release
}

/**
 * Wait for the next subscription request, and prepare to wait for the one after it
 */
async function subscriptionAsked() {
  await nextCall
  nextCall = new Promise((resolve) => (announceCall = resolve))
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

describe('liveIncrementalQuery', () => {
  it('subscribes only to the first and the newest query when the query changes while the first one is still being built', async () => {
    const release = holdNextSubscription()
    const name = ref('a')
    const labels = labelsNamed(() => name.value)
    const shown: unknown[] = []
    watch(labels.rows, (rows) => shown.push(rows?.map((row) => row.name)))
    await subscriptionAsked()
    for (const next of ['b', 'c', 'd']) {
      name.value = next
      await nextTick()
    }
    release()

    await until(() => !labels.pending.value)
    expect(labels.rows.value?.map((row) => row.name)).toEqual(['d'])
    await calls[0]!.unsubscribed
    expect(calls.map((call) => call.name)).toEqual(['a', 'd'])
    expect(shown).toEqual([['d']])
    labels.scope.stop()
  })

  it('subscribes again at once when the leader changes while a query is still being built', async () => {
    const release = holdNextSubscription()
    const labels = labelsNamed(() => 'b')
    await subscriptionAsked()
    database.leaderEpoch.value += 1

    await until(() => !labels.pending.value)
    expect(labels.rows.value?.map((row) => row.name)).toEqual(['b'])
    labels.scope.stop()
    release()
    await calls[0]!.unsubscribed
  })

  it('leaves no subscription behind when stopped while a query is still being built', async () => {
    const release = holdNextSubscription()
    const name = ref('a')
    const labels = labelsNamed(() => name.value)
    await subscriptionAsked()
    name.value = 'b'
    await nextTick()
    labels.scope.stop()
    release()

    await calls[0]!.unsubscribed
    expect(calls.map((call) => call.name)).toEqual(['a'])
  })
})
