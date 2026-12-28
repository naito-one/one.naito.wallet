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
import { hasWebcat } from '../lib/webcat'
import { deferredClient } from './deferred'
import { answerFileRequest, FILE_REQUEST } from './files'
import {
  BOOT_REPORT,
  DRAIN_REPLY,
  DRAIN_REQUEST,
  FLUSH_REPORT,
  type FlushState,
} from './flush'
import { inlineParams, subscribeLive } from './live'
import { isMigrated } from './migrated'
import { DB_NAME } from './name'
import * as schema from './schema'
import { allowOpening, markBooted, markBooting } from './support'

export { UNUSED_LIVE_QUERIES } from './live'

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
 * Connection to a database that failed to migrate. The app never gets it, only the backup does. Undefined otherwise
 */
export const unmigrated = shallowRef<LocalPg>()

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
  await allowOpening()
  // closed while the user was asked. the next open connects
  if (mine !== generation) {
    return
  }
  const made = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
  })
  made.addEventListener('message', onWorkerMessage)
  // set before connecting, because the migrations write and report flushes before that
  holder = made
  const connected = (await PGliteWorker.create(made, {
    id: DB_NAME,
    extensions: { live },
    // the worker can't see the extension
    meta: { webcat: hasWebcat() },
  })) as LocalPg
  if (mine !== generation) {
    forget(made)
    await connected.close()
    return
  }
  // the app's queries would fail on the old schema, so they wait for a connection that never comes
  if (!(await isMigrated(connected))) {
    unmigrated.value = connected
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
  if (event.target !== holder) {
    return
  }
  if (event.data?.type === FILE_REQUEST) {
    void answerFileRequest(event)
    return
  }
  if (event.data?.type === BOOT_REPORT) {
    markBooting()
    return
  }
  if (event.data?.type !== FLUSH_REPORT) {
    return
  }
  const state = event.data as FlushState
  unflushed.value = state.unflushed
  flushFailures.value = state.failures
  // the first write to disk is where a 32-bit renderer crashes, so a boot that got past it works
  if (!state.unflushed && state.failures === 0) {
    markBooted()
  }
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
  const connected = current.value ?? unmigrated.value
  current.value = undefined
  unmigrated.value = undefined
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
 * Live query on a Drizzle select, with rows mapped like Drizzle results. Subscribes again on reconnection
 *
 * Pages showing the same query share it. A page shown again reuses its query instead of building it, see `subscribeLive`
 *
 * @param query Select to watch, or a getter of it. A getter subscribes again when its dependencies change
 * @param key Column identifying a row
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
  /**
   * Release the current query's subscription
   */
  let stop = () => {}

  watch(
    [current, source, leaderEpoch],
    ([connected, select, epoch]) => {
      // released after subscribing the new query, so a query that didn't change keeps its rows
      const previous = stop
      stop = () => {}
      pending.value = true
      if (!connected) {
        previous()
        return
      }
      let compiled
      try {
        const { sql, params } = dialect.sqlToQuery(select.getSQL())
        compiled = {
          sql: inlineParams(sql, params),
          fields: orderSelectedFields(select._.config.fields),
        }
      } catch (err) {
        previous()
        pending.value = false
        console.error('Failed to subscribe a live query', err)
        return
      }
      const { fields } = compiled
      // results of a previous query may still arrive
      let current = true
      const lease = subscribeLive(connected, epoch, compiled.sql, key.name, {
        rows(results, columns) {
          if (!current) {
            return
          }
          rows.value = results.map((row) =>
            mapResultRow<T[number]>(
              fields,
              columns.map((column) => row[column]),
              undefined,
            ),
          ) as T
          pending.value = false
        },
        failed(err) {
          if (current) {
            // no results will come, so callers stop waiting and keep the previous rows
            pending.value = false
          }
          console.error('Failed to subscribe a live query', err)
        },
      })
      previous()
      stop = () => {
        current = false
        lease.release()
      }
    },
    { immediate: true },
  )
  onScopeDispose(() => stop())

  return { rows, pending }
}
