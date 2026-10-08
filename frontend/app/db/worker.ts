import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import {
  createFlushScheduler,
  DRAIN_REPLY,
  DRAIN_REQUEST,
  FLUSH_REPORT,
  type FlushScheduler,
} from './flush'
import migrations from './migrations/export.json'
import { DB_NAME } from './name'
import * as schema from './schema'

/**
 * The scheduler writing the database to disk, in the tab elected leader. Every other tab's worker holds no database and leaves this undefined
 */
let flushing: FlushScheduler | undefined

// answered whether this worker is the leader or not. A follower holds no database, so it has nothing of its own that could be unwritten and answers at once: without this its drain would wait for a reply that never comes
addEventListener('message', (event: MessageEvent) => {
  if (event.data?.type !== DRAIN_REQUEST) {
    return
  }
  const drained = flushing?.drain() ?? Promise.resolve(true)
  void drained.then((flushed) => postMessage({ type: DRAIN_REPLY, flushed }))
})

/**
 * The database itself, in the tab elected leader. Every other tab sends it their queries, so one tab holds IndexedDB and Postgres runs once however many tabs are open
 *
 * `init` runs on the leader only, so the migrations run once per election rather than once per tab
 *
 * The `live` extension is declared by the main thread instead, on `PGliteWorker`, since that is where live queries are subscribed
 */
worker({
  async init() {
    // `relaxedDurability` is deliberately not set: under it PGlite never looks at the result of writing to IndexedDB, so a failure is silent and whatever hadn't landed when the tab went away is lost. The scheduling is taken over below instead, which costs a write nothing and still knows where the data is. See `docs/decisions.md`
    const pg = new PGlite(`idb://${DB_NAME}`)

    // bound before the override replaces the method, and only ever called one at a time: PGlite's own `syncToFs` drops a call that arrives while it has one scheduled, which would otherwise look like a flush that wrote nothing
    const flush = pg.syncToFs.bind(pg)
    flushing = createFlushScheduler({
      flush,
      report: (state) => postMessage({ type: FLUSH_REPORT, ...state }),
    })

    let scheduled = false
    // `execProtocolRaw` awaits `this.syncToFs()` after every message it sends Postgres, so replacing the method is what keeps a write from waiting for the disk
    pg.syncToFs = async () => {
      scheduled = true
      flushing?.schedule()
    }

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

    // PGlite reaching its own flush through the instance is undocumented, so a release that stopped doing it would silently put every write back to waiting for the disk. The migrations above write enough to prove it either way
    if (!scheduled) {
      console.error(
        '❌ PGlite no longer flushes through `syncToFs` on the instance: every write is now waiting for the disk, and nothing reports what is unflushed',
      )
    }

    return pg
  },
})
