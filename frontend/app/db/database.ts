import { PGlite, type PGliteInterfaceExtensions } from '@electric-sql/pglite'
import { live } from '@electric-sql/pglite/live'
import { drizzle } from 'drizzle-orm/pglite'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import migrations from './migrations/export.json'
import * as schema from './schema'
import { useLiveIncrementalQuery } from '@electric-sql/pglite-vue'
import { computed } from 'vue'
import {
  mapResultRow,
  orderSelectedFields,
  type AnyColumn,
  type SelectedFieldsOrdered,
  type SQLWrapper,
} from 'drizzle-orm'
import type { PgColumn, PgSelectConfig } from 'drizzle-orm/pg-core'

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

const dbName = 'one.naito.wallet'

const dialect = new PgDialect()
export const pg = new PGlite(`idb://${dbName}`, {
  // https://github.com/electric-sql/pglite/issues/1065
  relaxedDurability: true,
  extensions: { live },
}) as PGlite &
  PGliteInterfaceExtensions<{
    live: typeof live
  }>

export const db = drizzle(pg, { schema: schema, logger: isDev })

// prevent multiple schema migrations to be run
let isLocalDBSchemaSynced = false

if (!isLocalDBSchemaSynced) {
  const start = performance.now()
  try {
    // @ts-ignore for a bit, TS realized the `session` key existed on `db._` but now it again thinks not...
    await dialect.migrate(migrations, db._.session, dbName)
    isLocalDBSchemaSynced = true
    console.info(
      `✅ Local database ready in ${Math.round(performance.now() - start)}ms`,
    )
  } catch (e) {
    console.error('❌ Local database schema migration failed', e)
  }
}

/**
 * Live query on a Drizzle select, with rows mapped the way Drizzle maps its own results: property names and decoded values
 * @param query The select to watch, typed from the builder itself
 * @param key The column that identifies a row, which the incremental query diffs by
 */
export function liveIncrementalQuery<T extends unknown[]>(
  query: SQLWrapper & { _: { result: T; config: PgSelectConfig } },
  key: PgColumn,
) {
  const sqlData = dialect.sqlToQuery(query.getSQL())
  const live = useLiveIncrementalQuery<Record<string, unknown>>(
    sqlData.sql,
    sqlData.params,
    key.name,
  )
  const fields = orderSelectedFields(query._.config.fields)
  const rows = computed(() => {
    const columns = live.fields.value
    return live.rows.value?.map((row) =>
      mapResultRow<T[number]>(
        fields,
        columns!.map(({ name }) => row[name]),
        undefined,
      ),
    ) as T | undefined
  })
  return { rows }
}
