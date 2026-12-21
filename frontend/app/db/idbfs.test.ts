import 'fake-indexeddb/auto'
import { PGlite } from '@electric-sql/pglite'
import { pgDump } from '@electric-sql/pglite-tools/pg_dump'
import { describe, expect, it } from 'vitest'
import { dropTemplateDatabases } from './compact'
import { hasDatabase, skipUnchangedFlushes } from './idbfs'

/**
 * Read the timestamp of every file IDBFS stored in IndexedDB, keyed by path
 */
async function stored(name: string): Promise<Record<string, number>> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  const store = db.transaction('FILE_DATA').objectStore('FILE_DATA')
  const [keys, values] = await Promise.all(
    [store.getAllKeys(), store.getAll()].map(
      (request) =>
        new Promise<unknown[]>((resolve, reject) => {
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        }),
    ),
  )
  db.close()
  return Object.fromEntries(
    keys!.map((key, i) => [
      key as string,
      (values![i] as { timestamp: Date }).timestamp.valueOf(),
    ]),
  )
}

/**
 * Read the timestamp of every file under `root` in PGlite's memory, keyed by path
 */
function inMemory(pg: PGlite, root: string): Record<string, number> {
  const fs = pg.Module.FS
  const files: Record<string, number> = {}
  const walk = (path: string) => {
    for (const name of fs.readdir(path)) {
      if (name === '.' || name === '..') {
        continue
      }
      const child = `${path}/${name}`
      const stat = fs.stat(child)
      files[child] = stat.mtime.valueOf()
      if (fs.isDir(stat.mode)) {
        walk(child)
      }
    }
  }
  walk(root)
  return files
}

/**
 * Open a PGlite in IndexedDB that skips unchanged flushes
 *
 * @returns The database, and the name of its IndexedDB database, which is also the path of its files in memory
 */
async function open() {
  const dataDir = `idb://idbfs-${crypto.randomUUID()}`
  const pg = new PGlite(dataDir)
  await pg.waitReady
  skipUnchangedFlushes(pg)
  const [name] = (await indexedDB.databases())
    .map((db) => db.name!)
    .filter((db) => dataDir.endsWith(db.split('/').at(-1)!))
  return { dataDir, pg, name: name! }
}

describe('skipUnchangedFlushes', () => {
  it('keeps IndexedDB holding exactly the files in memory, through writes, deletions, a dropped table and a rewritten one', async () => {
    const { dataDir, pg, name } = await open()

    await pg.exec(`
      CREATE TABLE kept (id int PRIMARY KEY, note text);
      CREATE TABLE dropped (id int);
      INSERT INTO kept SELECT g, repeat('x', 500) FROM generate_series(1, 2000) g;
      INSERT INTO dropped SELECT generate_series(1, 1000);
    `)
    expect(await stored(name)).toEqual(inMemory(pg, name))

    await pg.exec(`DELETE FROM kept WHERE id > 1000; DROP TABLE dropped;`)
    // gives the table new files and deletes its old ones
    await pg.exec('VACUUM FULL kept')
    await pg.exec('CHECKPOINT')
    expect(await stored(name)).toEqual(inMemory(pg, name))
    await pg.close()

    const reopened = new PGlite(dataDir)
    const { rows } = await reopened.query<{ kept: number; dropped: unknown }>(
      `SELECT count(*)::int AS kept, to_regclass('dropped') AS dropped FROM kept`,
    )
    expect(rows).toEqual([{ kept: 1000, dropped: null }])
    await reopened.close()
  })

  it('stores the files of a folder moved onto an empty folder', async () => {
    const { pg, name } = await open()
    const fs = pg.Module.FS
    fs.mkdir(`${name}/moved`)
    fs.mkdir(`${name}/empty`)
    fs.writeFile(`${name}/moved/file`, 'content')
    await pg.exec('SELECT 1')

    fs.rename(`${name}/moved`, `${name}/empty`)
    await pg.exec('SELECT 1')
    expect(await stored(name)).toEqual(inMemory(pg, name))
    await pg.close()
  })

  it('never stores the files of a temporary table', async () => {
    const { pg, name } = await open()
    await pg.exec(`
      CREATE TABLE kept (id int);
      CREATE TEMP TABLE scratch (id int);
      INSERT INTO scratch SELECT generate_series(1, 1000);
    `)

    const temporary = Object.keys(inMemory(pg, name)).filter((path) =>
      /\/t\d+_\d+/.test(path),
    )
    expect(temporary).not.toEqual([])
    const files = await stored(name)
    expect(temporary.filter((path) => path in files)).toEqual([])
    expect(Object.keys(files).length).toBe(
      Object.keys(inMemory(pg, name)).length - temporary.length,
    )
    await pg.close()
  })

  it('stores none of the files of the template databases once they are dropped, and the database still opens and dumps', async () => {
    const { dataDir, pg, name } = await open()
    await pg.exec('CREATE TABLE kept (id int); INSERT INTO kept VALUES (1)')
    const before = Object.keys(await stored(name)).length

    await dropTemplateDatabases(pg)
    // a second boot finds nothing to drop
    await dropTemplateDatabases(pg)
    await pg.exec('CHECKPOINT')

    const files = await stored(name)
    expect(files).toEqual(inMemory(pg, name))
    expect(Object.keys(files).length).toBeLessThan(before / 2)
    await pg.close()

    const reopened = new PGlite(dataDir)
    const { rows } = await reopened.query('SELECT id FROM kept')
    expect(rows).toEqual([{ id: 1 }])
    expect(await (await pgDump({ pg: reopened })).text()).toContain('kept')
    await reopened.close()
  })
})

describe('hasDatabase', () => {
  it('finds no database where IndexedDB holds nothing, and creates nothing looking', async () => {
    const dataDir = `idbfs-${crypto.randomUUID()}`
    expect(await hasDatabase(dataDir)).toBe(false)
    const names = (await indexedDB.databases()).map((db) => db.name)
    expect(names.filter((name) => name?.endsWith(dataDir))).toEqual([])
  })

  it('finds no database where a first boot stopped before writing one', async () => {
    const dataDir = `idbfs-${crypto.randomUUID()}`
    // the store IDBFS creates when it mounts, still empty
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(`/pglite/${dataDir}`, 21)
      request.onupgradeneeded = () =>
        request.result.createObjectStore('FILE_DATA')
      request.onsuccess = () => {
        request.result.close()
        resolve()
      }
      request.onerror = () => reject(request.error)
    })
    expect(await hasDatabase(dataDir)).toBe(false)
  })

  it('finds the database PGlite wrote, and PGlite opens it again afterwards', async () => {
    const { dataDir, pg } = await open()
    await pg.exec('CREATE TABLE kept (id int)')
    await pg.close()

    expect(await hasDatabase(dataDir.slice('idb://'.length))).toBe(true)
    const reopened = new PGlite(dataDir)
    expect(
      (await reopened.query(`SELECT to_regclass('kept') AS t`)).rows,
    ).toEqual([{ t: 'kept' }])
    await reopened.close()
  })
})
