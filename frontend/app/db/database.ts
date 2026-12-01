import { Duration } from 'luxon'
import type { PGliteInterfaceExtensions } from '@electric-sql/pglite'
import { live } from '@electric-sql/pglite/live'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import {
  mapResultRow,
  orderSelectedFields,
  type AnyColumn,
  type SelectedFieldsOrdered,
  type SQLWrapper,
} from 'drizzle-orm'
import type { PgColumn, PgSelectConfig } from 'drizzle-orm/pg-core'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle, type PgliteDatabase } from 'drizzle-orm/pglite'
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { deferredClient } from './deferred'
import {
  DRAIN_REPLY,
  DRAIN_REQUEST,
  FLUSH_REPORT,
  type FlushState,
} from './flush'
import { DB_NAME } from './name'
import * as schema from './schema'

// exported at runtime but marked @internal, so missing from drizzle-orm's typings
declare module 'drizzle-orm' {
  function orderSelectedFields(
    fields: Record<string, unknown>,
  ): SelectedFieldsOrdered<AnyColumn>
  function mapResultRow<T>(
    columns: SelectedFieldsOrdered<AnyColumn>,
    row: unknown[],
    joinsNotNullableMap: Record<string, boolean> | undefined,
  ): T
}

const isDev = process.env.NODE_ENV === 'development'

const dialect = new PgDialect()

/**
 * Connection to the database worker. Undefined while closed or not opened yet
 */
// reactive, so live queries resubscribe when a restored tab reconnects
const current = shallowRef<LocalPg>()

/**
 * Callers waiting for a connection, resolved by the next `openDatabase`
 */
let waiting: ((connection: LocalPg) => void)[] = []

/**
 * Open in progress, so we never create two workers at once
 */
let opening: Promise<void> | undefined

/**
 * Incremented by every close, so an open interrupted by a close is discarded
 */
let generation = 0

/**
 * Worker of the current connection. Also reports the flush state
 */
let holder: Worker | undefined

/**
 * True if the database has writes that aren't on disk yet
 *
 * Always false in tabs that don't hold the database, because closing them loses nothing
 */
export const unflushed = shallowRef(false)

/**
 * Number of consecutive flush rounds that gave up. Above 1, we warn the user that writing to disk fails
 */
export const flushFailures = shallowRef(0)

/**
 * Timeout in ms of `drainDatabase`
 */
// a worker whose leader left mid-request never answers
const DRAIN_TIMEOUT = Duration.fromObject({ seconds: 3 }).toMillis()

export type LocalPg = PGliteWorker &
  PGliteInterfaceExtensions<{ live: typeof live }>

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * The database, through the current leader tab. Read it at the point of use, after `whenDatabaseReady` resolved
 */
export let pg!: LocalPg

/**
 * Get the current connection, or a promise of the next one
 */
function connection(): LocalPg | Promise<LocalPg> {
  return current.value ?? new Promise((resolve) => waiting.push(resolve))
}

/**
 * Resolves once there is a connection
 *
 * Only needed before using `pg`. Queries through `db` and live queries wait by themselves
 */
export async function whenDatabaseReady(): Promise<void> {
  await connection()
}

/**
 * Drizzle on the current connection. Stays valid across reconnections
 */
export const db: LocalDb = drizzle({
  client: deferredClient(connection),
  schema,
  logger: isDev,
})

/**
 * Connect to the worker holding the database, joining the leader election
 */
export function openDatabase(): Promise<void> {
  opening ??= connect().catch((err) => {
    opening = undefined
    throw err
  })
  return opening
}

async function connect() {
  const mine = generation
  const made = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
  })
  made.addEventListener('message', onWorkerMessage)
  // set before connecting, because the migrations write and report flushes before that
  holder = made
  const connected = (await PGliteWorker.create(made, {
    id: DB_NAME,
    extensions: { live },
  })) as LocalPg
  if (mine !== generation) {
    forget(made)
    await connected.close()
    return
  }
  watchLeader(connected)
  pg = connected
  current.value = connected
  const pending = waiting
  waiting = []
  for (const resolve of pending) {
    resolve(connected)
  }
}

/**
 * Number of times the leader tab changed. Live queries must resubscribe on change
 *
 * A live query's views live in the leader's database. When the leader leaves, queries still work but subscriptions silently die
 */
export const leaderEpoch = shallowRef(0)

/**
 * Delay in ms to receive both announcements of a leader change
 */
// the two announcements arrive a few milliseconds apart
const ANNOUNCEMENTS_IN = 100

/**
 * Increment `leaderEpoch` when the connection's leader changes
 *
 * We wait until a new leader is elected. A change is announced twice, and the second announcement rejects work started on the first with `LeaderChangedError`
 */
function watchLeader(connected: LocalPg) {
  let settling = false
  connected.onLeaderChange(() => {
    // ignore the startup election, before anything is subscribed
    if (!connected.ready || current.value !== connected || settling) {
      return
    }
    settling = true
    // wait for both announcements. they arrive in any order, and only one marks the connection as leaderless
    setTimeout(() => {
      void connected.waitReady.then(() => {
        settling = false
        if (current.value === connected) {
          leaderEpoch.value += 1
        }
      })
    }, ANNOUNCEMENTS_IN)
  })
}

/**
 * Stop listening to a worker, and release it if it is `holder`
 */
function forget(worker: Worker) {
  worker.removeEventListener('message', onWorkerMessage)
  if (holder === worker) {
    holder = undefined
  }
}

function onWorkerMessage(event: MessageEvent) {
  // ignore late reports from a terminated worker
  if (event.target !== holder || event.data?.type !== FLUSH_REPORT) {
    return
  }
  const state = event.data as FlushState
  unflushed.value = state.unflushed
  flushFailures.value = state.failures
}

/**
 * Write the database to disk and wait for it. Retries if the last round gave up
 *
 * Call it when the tab is hidden or a dialog holds the page. `pagehide` is too late, the page freezes 2ms after it
 *
 * @returns True if the database is on disk. False on failure or timeout
 */
export function drainDatabase(): Promise<boolean> {
  const target = holder
  if (!target) {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    const finish = (flushed: boolean) => {
      target.removeEventListener('message', listen)
      clearTimeout(timer)
      resolve(flushed)
    }
    const listen = (event: MessageEvent) => {
      if (event.data?.type === DRAIN_REPLY) {
        finish(event.data.flushed === true)
      }
    }
    const timer = setTimeout(() => finish(false), DRAIN_TIMEOUT)
    target.addEventListener('message', listen)
    target.postMessage({ type: DRAIN_REQUEST })
  })
}

/**
 * Disconnect from the worker. If this tab is the leader, another tab takes over the database
 */
export async function closeDatabase() {
  const connected = current.value
  current.value = undefined
  opening = undefined
  generation += 1
  if (holder) {
    forget(holder)
  }
  // the next worker reports its own state
  unflushed.value = false
  flushFailures.value = 0
  await connected?.close()
}

/**
 * Ask the browser not to evict the local database when storage runs low
 *
 * Call it from a click, because Firefox asks the user. Asking again later is allowed
 *
 * @returns True if the storage is persistent
 */
export async function requestPersistence(): Promise<boolean> {
  if (typeof navigator.storage?.persist !== 'function') {
    return false
  }
  return (
    (await navigator.storage.persisted()) || (await navigator.storage.persist())
  )
}

// not awaited, so the app renders while PGlite loads. a page prerendered at build time has no PGlite
if (import.meta.client) {
  openDatabase().catch((err) =>
    console.error('Failed to open the local database', err),
  )
}

/**
 * Drizzle select, typed from the builder
 */
type LiveSelect<T extends unknown[]> = SQLWrapper & {
  _: { result: T; config: PgSelectConfig }
}

/**
 * Live query subscription, with its connection and leader
 */
type Subscription = {
  connection: LocalPg
  epoch: number
  unsubscribe: () => Promise<void>
}

/**
 * Unsubscribe a live query. Does nothing if its connection is closed
 *
 * On a new leader the unsubscribe fails, because the views are gone. We still send it, because it also removes the notification listener from this tab
 */
async function drop(subscription: Subscription) {
  if (subscription.connection.closed) {
    return
  }
  const stale = subscription.epoch !== leaderEpoch.value
  try {
    await subscription.unsubscribe()
  } catch (err) {
    // expected to fail on a new leader
    if (!stale) {
      throw err
    }
  }
}

/**
 * Live query on a Drizzle select, with rows mapped like Drizzle results. Resubscribes on reconnection
 *
 * @param query Select to watch, or a getter of it. A getter resubscribes when its dependencies change
 * @param key Column identifying a row, used to diff results
 */
export function liveIncrementalQuery<T extends unknown[]>(
  query: LiveSelect<T> | (() => LiveSelect<T>),
  key: PgColumn,
) {
  const source =
    typeof query === 'function'
      ? computed(query)
      : shallowRef(query as LiveSelect<T>)
  const rows = shallowRef<T>()
  /**
   * True until the current query's first results arrive. Until then, `rows` holds the results of the previous query
   */
  const pending = shallowRef(true)
  let held: Subscription | undefined
  /**
   * Subscription still being built, with the connection and the leader it is built against
   */
  let building: { connection: LocalPg; epoch: number } | undefined
  // id of the newest run. An older run must not write rows or stay subscribed
  let latest = 0
  let disposed = false

  // nobody awaits the teardown, so we log its errors here
  async function release(subscription: Subscription) {
    try {
      await drop(subscription)
    } catch (err) {
      // at worst some unused views stay behind
      console.warn('Failed to unsubscribe a live query', err)
    }
  }

  function stop() {
    if (held) {
      void release(held)
      held = undefined
    }
  }

  /**
   * Returns true if a subscription is being built against the current connection and leader
   */
  function buildingOnCurrent(): boolean {
    return (
      building !== undefined &&
      building.connection === current.value &&
      building.epoch === leaderEpoch.value
    )
  }

  /**
   * Subscribe to the newest select on the current connection
   */
  function subscribe() {
    const connected = current.value
    if (disposed || !connected) {
      return
    }
    const run = latest
    const epoch = leaderEpoch.value
    let compiled
    try {
      compiled = {
        ...dialect.sqlToQuery(source.value.getSQL()),
        fields: orderSelectedFields(source.value._.config.fields),
      }
    } catch (err) {
      pending.value = false
      console.error('Failed to subscribe a live query', err)
      return
    }
    const { sql, params, fields } = compiled
    const attempt = { connection: connected, epoch }
    building = attempt
    void connected.live
      .incrementalQuery<Record<string, unknown>>(
        sql,
        params,
        key.name,
        (results) => {
          if (run !== latest) {
            return
          }
          rows.value = results.rows.map((row) =>
            mapResultRow<T[number]>(
              fields,
              results.fields.map(({ name }) => row[name]),
              undefined,
            ),
          ) as T
          pending.value = false
        },
      )
      .then((subscription) => {
        const made: Subscription = {
          connection: connected,
          epoch,
          unsubscribe: () => subscription.unsubscribe(),
        }
        // keep the subscription only if no newer run started. A new run starts when the SQL, the connection or the leader changes
        if (run === latest) {
          held = made
        } else {
          void release(made)
        }
      })
      .catch((err) => {
        if (run === latest) {
          // no results will come, so callers stop waiting and keep the previous rows
          pending.value = false
        }
        console.error('Failed to subscribe a live query', err)
      })
      .finally(() => {
        // a reconnection or a new leader started a newer subscription. That one subscribes to the newest select
        if (building !== attempt) {
          return
        }
        building = undefined
        if (run !== latest) {
          subscribe()
        }
      })
  }

  // the worker builds subscriptions one at a time, so we wait for the one being built rather than queueing one per change
  // a subscription on a closed connection or a replaced leader may never settle, so a reconnection doesn't wait for it
  watch(
    [current, source, leaderEpoch],
    () => {
      stop()
      latest += 1
      pending.value = true
      if (!buildingOnCurrent()) {
        subscribe()
      }
    },
    { immediate: true },
  )
  onScopeDispose(() => {
    disposed = true
    latest += 1
    stop()
  })

  return { rows, pending }
}
