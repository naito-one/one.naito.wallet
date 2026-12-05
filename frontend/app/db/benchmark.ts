// dev-only worker comparing PGlite's storages on a copy of the local database. The real database is never opened here
import { PGlite } from '@electric-sql/pglite'

/**
 * Message the page sends to start the benchmark
 */
export interface BenchmarkRequest {
  /**
   * The local database, from `dumpDataDir`
   */
  dump: Blob
  /**
   * How many times to copy the records, so a small wallet stands in for a large one
   */
  scale: number
}

/**
 * Message the worker sends for each result line, then once with `done` when it finished or failed
 */
export interface BenchmarkReport {
  line?: string
  done?: boolean
}

const STORAGES = [
  { name: 'IndexedDB', dataDir: 'idb://nt1-benchmark' },
  { name: 'OPFS', dataDir: 'opfs-ahp://nt1-benchmark' },
]

const COLD_OPENS = 3
const SINGLE_WRITES = 10
const BATCH_SIZE = 100

function log(line: string) {
  postMessage({ line } satisfies BenchmarkReport)
}

async function time<T>(run: () => Promise<T>): Promise<[number, T]> {
  const start = performance.now()
  const result = await run()
  return [Math.round(performance.now() - start), result]
}

async function removeStorages() {
  await new Promise((resolve) => {
    const request = indexedDB.deleteDatabase('/pglite/nt1-benchmark')
    request.onsuccess = request.onerror = request.onblocked = resolve
  })
  const root = await navigator.storage.getDirectory()
  await root
    .removeEntry('nt1-benchmark', { recursive: true })
    .catch(() => undefined)
}

async function countRecords(pg: PGlite): Promise<number> {
  const { rows } = await pg.query<{ count: number }>(
    'SELECT count(*)::int AS count FROM records',
  )
  return rows[0]!.count
}

async function bench(
  name: string,
  dataDir: string,
  { dump, scale }: BenchmarkRequest,
) {
  log(`— ${name}`)
  const [loadMs, loaded] = await time(() =>
    PGlite.create(dataDir, { loadDataDir: dump }),
  )
  log(`load the copy and write it: ${loadMs} ms`)
  if (scale > 1) {
    // no sync triggers, so the copies don't fill the outbox
    await loaded.exec(`SET session_replication_role = replica`)
    const [scaleMs] = await time(async () => {
      await loaded.exec(
        `INSERT INTO records (id, account_id, category_id, value, payee, description, datetime, created, op_time, deleted)
         SELECT gen_random_uuid(), account_id, category_id, value, payee, description, datetime, created, op_time, deleted
         FROM records, generate_series(2, ${scale})`,
      )
      // its own statement, because VACUUM can't run inside the transaction of a multi-statement query
      await loaded.exec('VACUUM ANALYZE records')
    })
    log(`copy the records ×${scale}: ${scaleMs} ms`)
  }
  const { rows } = await loaded.query<{ size: string }>(
    `SELECT pg_size_pretty(pg_database_size(current_database())) AS size`,
  )
  log(`${await countRecords(loaded)} records, database ${rows[0]!.size}`)
  await loaded.close()

  let pg!: PGlite
  for (let i = 1; i <= COLD_OPENS; i++) {
    let openMs: number
    ;[openMs, pg] = await time(() => PGlite.create(dataDir))
    const [countMs] = await time(() => countRecords(pg))
    const [listMs] = await time(() =>
      pg.query('SELECT * FROM records ORDER BY datetime DESC LIMIT 50'),
    )
    log(
      `open ${i}: ${openMs} ms, then count ${countMs} ms, list 50 ${listMs} ms`,
    )
    if (i < COLD_OPENS) {
      await pg.close()
    }
  }

  // each query waits for its own write to reach the disk, since nothing here relaxes durability
  const { rows: ids } = await pg.query<{ id: string }>(
    `SELECT id FROM records ORDER BY random() LIMIT ${SINGLE_WRITES}`,
  )
  const writes: number[] = []
  for (const { id } of ids) {
    const [writeMs] = await time(() =>
      pg.query(
        `UPDATE records SET description = coalesce(description, '') || '.' WHERE id = $1`,
        [id],
      ),
    )
    writes.push(writeMs)
  }
  writes.sort((a, b) => a - b)
  log(
    `update 1 record: median ${writes[Math.floor(writes.length / 2)]} ms, max ${writes.at(-1)} ms`,
  )

  const [batchMs] = await time(() =>
    pg.exec(
      `INSERT INTO records (id, account_id, category_id, value, payee, description, datetime, created)
       SELECT gen_random_uuid(), account_id, category_id, value, payee, description, datetime, created
       FROM records LIMIT ${BATCH_SIZE}`,
    ),
  )
  log(`insert ${BATCH_SIZE} records in one statement: ${batchMs} ms`)
  await pg.close()
}

addEventListener('message', async (event: MessageEvent<BenchmarkRequest>) => {
  try {
    log(
      `${navigator.userAgent}\ncopy of the local database: ${(event.data.dump.size / 1024 / 1024).toFixed(1)} MB`,
    )
    for (const { name, dataDir } of STORAGES) {
      await removeStorages()
      try {
        await bench(name, dataDir, event.data)
      } catch (err) {
        log(`${name} failed: ${err instanceof Error ? err.message : err}`)
      }
    }
  } finally {
    await removeStorages()
    postMessage({ done: true } satisfies BenchmarkReport)
  }
})
