// moves a database written by an older PGlite breaking version into the current one. See "Upgrading PGlite" in the README
import type { PGlite } from '@electric-sql/pglite'

/**
 * Functions dumping the databases of older PGlite breaking versions to SQL. Keyed by database name, newest first
 *
 * Each entry opens its database with that version's PGlite and dumps it with the matching `pgDump`, both imported dynamically from aliased packages
 */
const upgrades: Record<string, () => Promise<string>> = {}

/**
 * Import the database an older PGlite breaking version wrote, then delete it
 *
 * Call it before overriding `syncToFs`, so the import is on disk before the old database is deleted
 */
export async function upgrade(pg: PGlite) {
  const older = await storedOlder()
  if (!older) {
    return
  }
  // migrations run after an import, so a migrated database already holds it. Then only deleting the old database failed
  if (!(await holdsMigrations(pg))) {
    console.info(`⏫ Upgrading the local database from ${older}`)
    await importDump(pg, await upgrades[older]!())
  }
  const deleting = indexedDB.deleteDatabase(idbName(older))
  // stays pending while a tab still on the older app holds the old database, and completes once it closes
  deleting.onerror = () =>
    console.error(
      `Failed to delete the local database ${older}`,
      deleting.error,
    )
}

/**
 * Run a dump in one transaction, so a crash leaves the database empty and the next boot imports it again
 */
export async function importDump(pg: PGlite, sql: string) {
  await pg.exec(`BEGIN;\n${sql}\nCOMMIT;`)
  // the dump empties `search_path` for the session
  await pg.exec('RESET search_path')
}

async function holdsMigrations(pg: PGlite): Promise<boolean> {
  const { rows } = await pg.query<{ found: boolean }>(
    `SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS found`,
  )
  return rows[0]!.found
}

/**
 * Get the name of the newest older database still in IndexedDB
 */
async function storedOlder(): Promise<string | undefined> {
  const stored = new Set(
    (await indexedDB.databases()).map((database) => database.name),
  )
  return Object.keys(upgrades).find((name) => stored.has(idbName(name)))
}

/**
 * Name of the IndexedDB database where PGlite stores `idb://<name>`
 */
function idbName(name: string): string {
  return `/pglite/${name}`
}
