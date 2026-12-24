// its own module, so the worker doesn't import the main thread's `database.ts`
/**
 * Breaking version of the installed `@electric-sql/pglite`. A new breaking version can't open the data of an older one
 *
 * The minor version below 1.0, such as `0.5`, and the major version from 1.0 on, such as `1`
 */
export const PGLITE_BREAKING_VERSION = '0.5'

/**
 * Name of the local database in IndexedDB. Also the id of the tabs' leader election
 *
 * Carries the PGlite breaking version that writes it. A newer version finds the older database to upgrade by its name
 */
export const DB_NAME = `one.naito.wallet@${PGLITE_BREAKING_VERSION}`

/**
 * Name of the IndexedDB database where PGlite stores `idb://<name>`
 */
export function idbName(name: string): string {
  return `/pglite/${name}`
}

/**
 * Arguments of `initdb` for a new database. 1 MB WAL files rather than 16 MB, since every flush that wrote anything rewrites the current one whole
 */
export const INITDB_PARAMS = ['--wal-segsize=1']

/**
 * Path the native apps serve the new database from, as a tarball, so their first boot skips `initdb`
 *
 * Not `.gz`: the Android build decompresses every asset ending in `.gz` and drops the extension, so that path answers 404 in the APK
 */
export const DATA_DIR_TARBALL = '/pglite-data.tgz'
