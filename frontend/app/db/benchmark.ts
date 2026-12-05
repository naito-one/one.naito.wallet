// dev-only worker comparing PGlite's storages on a copy of the local database. The real database is never opened here
import { PGlite, type PGliteOptions } from '@electric-sql/pglite'
import { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'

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

interface Storage {
  name: string
  /**
   * Options opening the storage. Null for a storage that keeps nothing, so it is only loaded once
   */
  options: ((files: number) => PGliteOptions) | null
}

const STORAGES: Storage[] = [
  // tells whether the copy loads at all, apart from any storage
  { name: 'Memory', options: null },
  { name: 'IndexedDB', options: () => ({ dataDir: 'idb://nt1-benchmark' }) },
  {
    name: 'OPFS',
    // one handle per file, with room for the files the writes add
    options: (files) => ({
      fs: new OpfsAhpFS('nt1-benchmark', { initialPoolSize: files * 2 + 500 }),
    }),
  },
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

/**
 * Count the files in a tar archive
 */
async function countFiles(tar: Blob): Promise<number> {
  const bytes = new Uint8Array(await tar.arrayBuffer())
  const decoder = new TextDecoder()
  let files = 0
  let offset = 0
  // an archive ends with a block of zeros
  while (offset + 512 <= bytes.length && bytes[offset] !== 0) {
    const size = parseInt(
      decoder.decode(bytes.subarray(offset + 124, offset + 136)).trim() || '0',
      8,
    )
    const type = bytes[offset + 156]
    // '0', or NUL in old archives
    if (type === 48 || type === 0) {
      files++
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

async function bench(
  { name, options }: Storage,
  files: number,
  { dump, scale }: BenchmarkRequest,
) {
  log(`— ${name}`)
  const [loadMs, loaded] = await time(() =>
    PGlite.create({ ...options?.(files), loadDataDir: dump }),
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

  let pg = loaded
  for (let i = 1; options && i <= COLD_OPENS; i++) {
    await pg.close()
    let openMs: number
    ;[openMs, pg] = await time(() => PGlite.create(options(files)))
    const [countMs] = await time(() => countRecords(pg))
    const [listMs] = await time(() =>
      pg.query('SELECT * FROM records ORDER BY datetime DESC LIMIT 50'),
    )
    log(
      `open ${i}: ${openMs} ms, then count ${countMs} ms, list 50 ${listMs} ms`,
    )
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
    const files = await countFiles(event.data.dump)
    log(
      `${navigator.userAgent}\ncopy of the local database: ${(event.data.dump.size / 1024 / 1024).toFixed(1)} MB in ${files} files`,
    )
    for (const storage of STORAGES) {
      await removeStorages()
      try {
        await bench(storage, files, event.data)
      } catch (err) {
        // Postgres writes why it failed to start in the console
        console.error(err)
        log(
          `${storage.name} failed: ${err instanceof Error ? err.message : err}`,
        )
      }
    }
  } finally {
    await removeStorages()
    postMessage({ done: true } satisfies BenchmarkReport)
  }
})
