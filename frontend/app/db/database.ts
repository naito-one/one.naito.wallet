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
  const connected = (await PGliteWorker.create(
    new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    { id: DB_NAME, extensions: { live } },
  )) as LocalPg
  if (mine !== generation) {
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
 * Follow a connection's leader, so `leaderEpoch` counts the changes that cost this tab its subscriptions
 */
function watchLeader(connected: LocalPg) {
  // the same change is announced twice, a few milliseconds apart: once by the new leader's broadcast and once by this tab's own worker
  let counted = false
  connected.onLeaderChange(() => {
    // the election every tab runs at startup announces a leader too, before the connection is ready and before anything is subscribed
    if (!connected.ready || current.value !== connected || counted) {
      return
    }
    counted = true
    setTimeout(() => (counted = false), 100)
    leaderEpoch.value += 1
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
 * A live query subscription, with the connection it was made on
 */
type Subscription = {
  connection: LocalPg
  unsubscribe: () => Promise<void>
}

/**
 * Tear a subscription down, unless the connection it was made on is already closed
 *
 * A subscription's views and temporary tables live in the leader's database, and the dropping of them is a query like any other. A closed connection has no channel left to send it on, so asking anyway only throws. Against a new leader it is a few harmless `drop ... if exists` statements
 */
async function drop(subscription: Subscription) {
  if (subscription.connection.closed) {
    return
  }
  await subscription.unsubscribe()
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
      // the connection this subscription belongs to, so one opened later isn't unsubscribed by an answer arriving late
      const connection = connected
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
