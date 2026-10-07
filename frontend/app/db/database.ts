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
  pg = connected
  current.value = connected
  const pending = waiting
  waiting = []
  for (const resolve of pending) {
    resolve(connected)
  }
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
  let unsubscribe: (() => Promise<void>) | undefined

  async function stop() {
    const previous = unsubscribe
    unsubscribe = undefined
    await previous?.()
  }

  watch(
    [current, source],
    ([connected, select]) => {
      void stop()
      if (!connected) {
        return
      }
      const { sql, params } = dialect.sqlToQuery(select.getSQL())
      const fields = orderSelectedFields(select._.config.fields)
      // the connection this subscription belongs to, so one opened later isn't unsubscribed by an answer arriving late
      const subscribed = connected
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
          if (current.value === subscribed) {
            unsubscribe = () => subscription.unsubscribe()
          } else {
            void subscription.unsubscribe()
          }
        })
    },
    { immediate: true },
  )
  onScopeDispose(() => void stop())

  return { rows }
}
