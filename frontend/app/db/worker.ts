import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'
import { drizzle } from 'drizzle-orm/pglite'
import { fetchThroughPage } from './files'
import {
  BOOT_REPORT,
  createFlushScheduler,
  DRAIN_REPLY,
  DRAIN_REQUEST,
  FLUSH_REPORT,
  type FlushScheduler,
} from './flush'
import { dropTemplateDatabases } from './compact'
import { LEGACY_SETS, moveIntoWalletSchema } from './legacy'
import { migrateFromLegacy } from './migrate'
import { hasDatabase, skipUnchangedFlushes } from './idbfs'
import { DATA_DIR_TARBALL, DB_NAME, INITDB_PARAMS } from './name'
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

/**
 * Download the tarball of a new database
 */
async function fetchTarball(): Promise<Blob> {
  const response = await fetch(DATA_DIR_TARBALL)
  if (!response.ok) {
    throw new Error(
      `Failed to download ${DATA_DIR_TARBALL}: ${response.status}`,
    )
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  // PGlite decompresses only a blob typed as gzip. a server sending the file with `Content-Encoding: gzip` makes the browser decompress it already
  const gzipped = bytes[0] === 0x1f && bytes[1] === 0x8b
  return new Blob([bytes], {
    type: gzipped ? 'application/gzip' : 'application/x-tar',
  })
}

/**
 * Open the database again without migrating it, so the user can download a backup before resetting it
 *
 * The migrations ran in one transaction, so the data is as the last release left it. We never write it to disk again
 */
async function openForBackup(): Promise<PGlite> {
  const pg = new PGlite(`idb://${DB_NAME}`, {
    initDbStartParams: INITDB_PARAMS,
  })
  await pg.waitReady
  pg.syncToFs = async () => {}
  await moveIntoWalletSchema(pg)
  return pg
}

// the database runs in the leader tab's worker, and other tabs send it their queries
// `init` runs on the leader only, so migrations run once per election
// the `live` extension is declared on `PGliteWorker` in the main thread, where live queries subscribe
worker({
  async init({ meta }) {
    postMessage({ type: BOOT_REPORT })
    fetchThroughPage(meta.webcat)
    // no `relaxedDurability`, because it ignores write failures. we schedule flushes ourselves below
    const pg = new PGlite(`idb://${DB_NAME}`, {
      initDbStartParams: INITDB_PARAMS,
      // the apps bundle a new database, so their first boot skips `initdb`. the download is local and costs nothing
      loadDataDir:
        import.meta.native && !(await hasDatabase(DB_NAME))
          ? await fetchTarball()
          : undefined,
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
      await migrateFromLegacy(db, LEGACY_SETS)
      console.info(
        `✅ Local database ready in ${Math.round(performance.now() - start)}ms`,
      )
    } catch (e) {
      console.error('❌ Local database schema migration failed', e)
      // a flush still running would fail once the instance closes
      await flushing?.drain()
      flushing = undefined
      // closing may hang on an instance that ran out of memory, so we don't wait for it
      void pg.close().catch(() => {})
      return await openForBackup()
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
