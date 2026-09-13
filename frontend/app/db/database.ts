import { PGlite, type PGliteInterfaceExtensions } from '@electric-sql/pglite'
import { live } from '@electric-sql/pglite/live'
import { drizzle } from 'drizzle-orm/pglite'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import migrations from './migrations/export.json'
import * as schema from './schema'
import { useLiveIncrementalQuery } from '@electric-sql/pglite-vue'
import type { WatchSource } from 'vue-demi'
import type { SQLWrapper } from 'drizzle-orm'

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

export function liveIncrementalQuery<Q>(
  query: SQLWrapper,
  key: string | WatchSource<string>,
) {
  const sqlData = dialect.sqlToQuery(query.getSQL())
  return useLiveIncrementalQuery<Q>(sqlData.sql, sqlData.params, key)
}
