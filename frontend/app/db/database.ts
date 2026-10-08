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
 * The connection to the worker holding the database, `undefined` until the first `openDatabase` has finished and between `closeDatabase` and the next one
 */
// reactive, so a live query resubscribes against the connection a restored tab opened
const current = shallowRef<LocalPg>()

/**
 * Whoever is waiting for a connection, resolved by the next `openDatabase`
 */
let waiting: ((connection: LocalPg) => void)[] = []

/**
 * The open in progress, so the app's own startup and a restored tab can't each create a worker
 */
let opening: Promise<void> | undefined

/**
 * Bumped by every close, so an open abandoned while it was still connecting hands nothing to a tab that has moved on
 */
let generation = 0

/**
 * The worker the current connection was made on, which is also what the flush state is asked of
 */
let holder: Worker | undefined

/**
 * Whether the database holds writes that are not on disk yet: a flush running, one queued behind it, or a round of them that gave up
 *
 * Only the tab holding the database reports this, since only its worker going away can lose a write. It stays false in every other tab, which is the truth for that tab. Read it wherever the app shows that it is busy, as well as before letting the page be unloaded
 */
export const unflushed = shallowRef(false)

/**
 * How many rounds of flushes have given up in a row. Above one, writing to disk is failing rather than merely slow, and the user is told so
 */
export const flushFailures = shallowRef(0)

/**
 * How long `drainDatabase` waits for the worker before giving up, in ms
 *
 * A worker whose leader went away mid-request answers nothing, and a caller on its way out of the page can't wait for ever
 */
const DRAIN_TIMEOUT = 3000

export type LocalPg = PGliteWorker &
  PGliteInterfaceExtensions<{ live: typeof live }>

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * The database, through whichever tab is currently the leader. Assigned by `openDatabase`, so read it at the point of use, and only once `whenDatabaseReady` has resolved
 */
export let pg!: LocalPg

/**
 * The current connection, or a promise for the one the next `openDatabase` makes
 */
function connection(): LocalPg | Promise<LocalPg> {
  return current.value ?? new Promise((resolve) => waiting.push(resolve))
}

/**
 * Resolves once there is a connection to run queries on, immediately when there already is one
 *
 * Only code reaching for `pg` itself has to wait. A query through `db` waits by itself, and a live query subscribes when the connection appears
 */
export async function whenDatabaseReady(): Promise<void> {
  await connection()
}

/**
 * Drizzle over whichever connection is current, which outlives every one of them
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
  // held from here rather than once it is connected, since the migrations write and report before that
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
 * How many times the tab holding the database has been replaced, which is what a subscription has to be made again for
 *
 * A live query's views and temporary tables live in the leader's own database, so the leader going away leaves every other tab subscribed to something that no longer exists. Nothing says so: queries keep working, against the new leader, and only the subscriptions are silently dead
 */
export const leaderEpoch = shallowRef(0)

/**
 * How long a leader change is given to be announced in full, in ms. The two announcements of one change arrive a few milliseconds apart
 */
const ANNOUNCEMENTS_IN = 100

/**
 * Follow a connection's leader, so `leaderEpoch` counts the changes that cost this tab its subscriptions
 *
 * The count moves only once the connection has a leader again. A change is announced before one has been elected, and announced a second time a few milliseconds later, and the second announcement rejects whatever the first one set going with `LeaderChangedError` — so anything subscribed or queried in answer to the first announcement is lost
 */
function watchLeader(connected: LocalPg) {
  let settling = false
  connected.onLeaderChange(() => {
    // the election every tab runs at startup announces a leader too, before the connection is ready and before anything is subscribed
    if (!connected.ready || current.value !== connected || settling) {
      return
    }
    settling = true
    // both announcements have to be in before the wait for a leader starts: they arrive in either order, and only one of them marks the connection as having no leader, so starting on the other one would wait for a leader that is still the old one and find it already there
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
 * Stop listening to a worker, and let go of it if it is the one held
 */
function forget(worker: Worker) {
  worker.removeEventListener('message', onWorkerMessage)
  if (holder === worker) {
    holder = undefined
  }
}

function onWorkerMessage(event: MessageEvent) {
  // a worker that has been terminated sends nothing more, but what it had already posted still arrives, and a report from the one before would say the wrong thing about the one held now
  if (event.target !== holder || event.data?.type !== FLUSH_REPORT) {
    return
  }
  const state = event.data as FlushState
  unflushed.value = state.unflushed
  flushFailures.value = state.failures
}

/**
 * Write the database to disk and wait for it, starting a round again if the last one gave up
 *
 * Called while there is still time, such as when the tab is hidden or while a dialog holds the page. It is no use on `pagehide`, which fires about two milliseconds before the page is frozen and, on a page that is going away, before `visibilitychange` as well
 *
 * @returns Whether the database is on disk. False where it isn't, or where the worker didn't answer in time, so a caller must not report the data as saved on the strength of this resolving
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
 * Disconnect from the worker, which releases the lock the leader holds and hands the database to another tab
 */
export async function closeDatabase() {
  const connected = current.value
  current.value = undefined
  opening = undefined
  generation += 1
  if (holder) {
    forget(holder)
  }
  // the state belonged to the worker this closes, and a tab that opens one again is told about its own
  unflushed.value = false
  flushFailures.value = 0
  await connected?.close()
}

/**
 * Ask the browser to keep the local database when the device runs out of room, which it otherwise evicts without asking. Everything written offline and not uploaded yet lives here
 *
 * Chrome decides from how much the site is used and Firefox asks the user, so this belongs in a click and never in startup code. A refusal is silent, and asking again later is allowed
 *
 * @returns Whether the storage is kept now
 */
export async function requestPersistence(): Promise<boolean> {
  if (typeof navigator.storage?.persist !== 'function') {
    return false
  }
  return (
    (await navigator.storage.persisted()) || (await navigator.storage.persist())
  )
}

// not awaited: the app paints its skeletons, and its unlock modal, while Postgres and its WebAssembly are still loading
openDatabase().catch((err) =>
  console.error('Failed to open the local database', err),
)

/**
 * A Drizzle select, typed from the builder itself
 */
type LiveSelect<T extends unknown[]> = SQLWrapper & {
  _: { result: T; config: PgSelectConfig }
}

/**
 * A live query subscription, with the connection and the leader it was made against
 */
type Subscription = {
  connection: LocalPg
  epoch: number
  unsubscribe: () => Promise<void>
}

/**
 * Tear a subscription down
 *
 * A subscription's views, temporary tables and prepared statements live in the leader's own database, and dropping them is a query like any other. A closed connection has no channel left to send it on and nothing left to drop, so it is left alone
 *
 * A leader that replaced the one the subscription was made against is different: it never held any of that, so the drop fails on the prepared statements, which PGlite deallocates by name without an `if exists`. It is sent anyway, because sending it is also what takes the subscription's notification listener off this tab — those live in the client, not in the database, and outlive the leader that the subscription belonged to. Left in place they answer every later write by querying views that are not there, which is a `relation ... does not exist` for as long as the tab is open, where sending the drop costs one of them once
 */
async function drop(subscription: Subscription) {
  if (subscription.connection.closed) {
    return
  }
  const stale = subscription.epoch !== leaderEpoch.value
  try {
    await subscription.unsubscribe()
  } catch (err) {
    // a drop aimed at a leader that never held it fails by design, and has done its work by then
    if (!stale) {
      throw err
    }
  }
}

/**
 * Live query on a Drizzle select, with rows mapped the way Drizzle maps its own results: property names and decoded values
 *
 * Resubscribes when the tab reconnects to the worker, since the connection it was closed with delivers nothing
 *
 * @param query The select to watch, or a getter returning it, which resubscribes whenever what it reads changes
 * @param key The column that identifies a row, which the incremental query diffs by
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
  let held: Subscription | undefined

  // every caller leaves this running, so a teardown that fails has nowhere to report but here
  async function stop() {
    const previous = held
    held = undefined
    if (!previous) {
      return
    }
    try {
      await drop(previous)
    } catch (err) {
      // what is left behind is a few views in a database this query no longer reads, which is not worth failing the subscription that replaces it over
      console.warn('Failed to unsubscribe a live query', err)
    }
  }

  watch(
    [current, source, leaderEpoch],
    ([connected, select]) => {
      void stop()
      if (!connected) {
        return
      }
      const { sql, params } = dialect.sqlToQuery(select.getSQL())
      const fields = orderSelectedFields(select._.config.fields)
      // the connection and the leader this subscription belongs to, so one made later isn't unsubscribed by an answer arriving late
      const connection = connected
      const epoch = leaderEpoch.value
      void connected.live
        .incrementalQuery<Record<string, unknown>>(
          sql,
          params,
          key.name,
          (results) => {
            rows.value = results.rows.map((row) =>
              mapResultRow<T[number]>(
                fields,
                results.fields.map(({ name }) => row[name]),
                undefined,
              ),
            ) as T
          },
        )
        .then((subscription) => {
          const made: Subscription = {
            connection,
            epoch,
            unsubscribe: () => subscription.unsubscribe(),
          }
          if (current.value === connection) {
            held = made
          } else {
            void drop(made)
          }
        })
    },
    { immediate: true },
  )
  onScopeDispose(() => void stop())

  return { rows }
}
