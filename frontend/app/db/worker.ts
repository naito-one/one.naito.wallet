import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import migrations from './migrations/export.json'
import { DB_NAME } from './name'
import * as schema from './schema'

/**
 * The database itself, in the tab elected leader. Every other tab sends it their queries, so one tab holds IndexedDB and Postgres runs once however many tabs are open
 *
 * `init` runs on the leader only, so the migrations run once per election rather than once per tab
 *
 * The `live` extension is declared by the main thread instead, on `PGliteWorker`, since that is where live queries are subscribed
 */
worker({
  async init() {
    const pg = new PGlite(`idb://${DB_NAME}`, {
      // https://github.com/electric-sql/pglite/issues/1065
      relaxedDurability: true,
    })
    const db = drizzle(pg, { schema })
    const start = performance.now()
    try {
      // @ts-ignore for a bit, TS realized the `session` key existed on `db._` but now it again thinks not...
      await new PgDialect().migrate(migrations, db._.session, DB_NAME)
      console.info(
        `✅ Local database ready in ${Math.round(performance.now() - start)}ms`,
      )
    } catch (e) {
      console.error('❌ Local database schema migration failed', e)
    }
    return pg
  },
})
