import type { PGlite, PGliteInterfaceExtensions } from '@electric-sql/pglite'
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
 * The connection to the worker holding the database, `undefined` between `closeDatabase` and the next `openDatabase`
 */
// reactive, so a live query resubscribes against the connection a restored tab opened
const current = shallowRef<LocalPg>()

export type LocalPg = PGliteWorker &
  PGliteInterfaceExtensions<{ live: typeof live }>

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * The database, through whichever tab is currently the leader
 */
export let pg!: LocalPg

/**
 * Drizzle over `pg`. Reassigned by `openDatabase`, so read it at the point of use rather than keeping a copy
 */
export let db!: LocalDb

/**
 * Connect to the worker holding the database, joining the leader election
 */
export async function openDatabase() {
  if (current.value) {
    return
  }
  const connection = (await PGliteWorker.create(
    new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    { id: DB_NAME, extensions: { live } },
  )) as LocalPg
  pg = connection
  db = drizzle(connection as unknown as PGlite, { schema, logger: isDev })
  current.value = connection
}

/**
 * Disconnect from the worker, which releases the lock the leader holds and hands the database to another tab
 */
export async function closeDatabase() {
  const connection = current.value
  current.value = undefined
  await connection?.close()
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

await openDatabase()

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
    ([connection, select]) => {
      void stop()
      if (!connection) {
        return
      }
      const { sql, params } = dialect.sqlToQuery(select.getSQL())
      const fields = orderSelectedFields(select._.config.fields)
      // the connection this subscription belongs to, so one opened later isn't unsubscribed by an answer arriving late
      const subscribed = connection
      void connection.live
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
