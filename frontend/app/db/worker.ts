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
import { dropTemplateDatabases } from './compact'
import migrations from './migrations/export.json'
import { skipUnchangedFlushes } from './idbfs'
import { DB_NAME } from './name'
import * as schema from './schema'
import { upgrade } from './upgrade'

/**
 * Flush scheduler. Undefined in workers of tabs that aren't the leader
 */
let flushing: FlushScheduler | undefined

// a follower holds no database, so it answers a drain right away
addEventListener('message', (event: MessageEvent) => {
  if (event.data?.type !== DRAIN_REQUEST) {
    return
  }
  const drained = flushing?.drain() ?? Promise.resolve(true)
  void drained.then((flushed) => postMessage({ type: DRAIN_REPLY, flushed }))
})

// the database runs in the leader tab's worker, and other tabs send it their queries
// `init` runs on the leader only, so migrations run once per election
// the `live` extension is declared on `PGliteWorker` in the main thread, where live queries subscribe
worker({
  async init() {
    // no `relaxedDurability`, because it ignores write failures. we schedule flushes ourselves below
    // every flush that wrote anything rewrites the current WAL file whole. a new database gets 1 MB WAL files rather than 16 MB
    const pg = new PGlite(`idb://${DB_NAME}`, {
      initDbStartParams: ['--wal-segsize=1'],
    })
    await pg.waitReady
    skipUnchangedFlushes(pg)
    // we let a failed upgrade fail the boot. migrating the empty database would mark it as upgraded, and the next boot would delete the old one
    await upgrade(pg)

    // bound before the override. called one at a time, because `syncToFs` drops a call while another is scheduled
    const flush = pg.syncToFs.bind(pg)
    flushing = createFlushScheduler({
      flush,
      report: (state) => postMessage({ type: FLUSH_REPORT, ...state }),
    })

    let scheduled = false
    // `execProtocolRaw` awaits `this.syncToFs()` after every message, so writes no longer wait for the disk
    pg.syncToFs = async () => {
      scheduled = true
      flushing?.schedule()
    }

    const db = drizzle(pg, { schema })
    const start = performance.now()
    try {
      // @ts-ignore `session` exists on `db._`, but its typings miss it
      await new PgDialect().migrate(migrations, db._.session, DB_NAME)
      console.info(
        `✅ Local database ready in ${Math.round(performance.now() - start)}ms`,
      )
    } catch (e) {
      console.error('❌ Local database schema migration failed', e)
    }
    // the next boot tries again
    await dropTemplateDatabases(pg).catch((e) =>
      console.error('Failed to drop the template databases', e),
    )

    // PGlite calling `syncToFs` through the instance is undocumented. the migrations write, so they prove the override works
    if (!scheduled) {
      console.error(
        '❌ PGlite no longer flushes through `syncToFs` on the instance: every write is now waiting for the disk, and nothing reports what is unflushed',
      )
    }

    return pg
  },
})
