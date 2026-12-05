import type { PGlite } from '@electric-sql/pglite'

type Callback = (err: unknown) => void

/**
 * Timestamps of the files stored in IndexedDB, keyed by path
 */
interface RemoteSet {
  type: 'remote'
  db: IDBDatabase
  entries: Record<string, { timestamp: Date }>
}

/**
 * The functions of Emscripten's IDBFS we replace. PGlite doesn't document them. Emscripten defines them in `src/lib/libidbfs.js`
 */
interface IdbfsInternals {
  syncfs: (mount: unknown, populate: boolean, callback: Callback) => void
  getRemoteSet: (
    mount: unknown,
    callback: (err: unknown, set?: RemoteSet) => void,
  ) => void
  storeRemoteEntry: (
    store: IDBObjectStore,
    path: string,
    entry: { timestamp: Date },
    callback: Callback,
  ) => void
  removeRemoteEntry: (
    store: IDBObjectStore,
    path: string,
    callback: Callback,
  ) => void
}

/**
 * Every file system call that changes a file's content or timestamp, or adds or removes a file
 */
const CHANGING_CALLS = [
  'write',
  'msync',
  'truncate',
  'ftruncate',
  'mknod',
  'mkdir',
  'symlink',
  'rename',
  'unlink',
  'rmdir',
  'utime',
] as const

/**
 * Make the flushes of a PGlite stored in IndexedDB skip the work that finds nothing to write
 *
 * Without this, every flush reads the timestamp of every file back from IndexedDB, and PGlite flushes after reads too
 */
export function skipUnchangedFlushes(pg: PGlite) {
  const fs = pg.Module.FS
  const idbfs = fs.filesystems.IDBFS as unknown as IdbfsInternals
  // undefined until we see a first change. if PGlite stops going through these calls, we never skip a flush
  let changed: boolean | undefined
  // the timestamp of every file in IndexedDB. we are its only writer, so we read it once
  let remote: RemoteSet | undefined

  for (const name of CHANGING_CALLS) {
    const call = fs[name] as (...args: unknown[]) => unknown
    fs[name] = ((...args: unknown[]) => {
      changed = true
      return call.apply(fs, args)
    }) as never
  }

  const { syncfs, getRemoteSet, storeRemoteEntry, removeRemoteEntry } = idbfs
  idbfs.syncfs = (mount, populate, callback) => {
    if (populate) {
      return syncfs(mount, populate, callback)
    }
    if (changed === false) {
      return callback(null)
    }
    // cleared before flushing, so a change made during the flush is flushed next time
    changed = false
    syncfs(mount, populate, (err) => {
      if (err) {
        // the transaction was rolled back, so the files we stored aren't in IndexedDB
        changed = true
        remote = undefined
      }
      callback(err)
    })
  }
  idbfs.getRemoteSet = (mount, callback) => {
    if (remote) {
      return callback(null, remote)
    }
    getRemoteSet(mount, (err, set) => {
      remote = set
      callback(err, set)
    })
  }
  idbfs.storeRemoteEntry = (store, path, entry, callback) => {
    if (remote) {
      remote.entries[path] = { timestamp: entry.timestamp }
    }
    storeRemoteEntry(store, path, entry, callback)
  }
  idbfs.removeRemoteEntry = (store, path, callback) => {
    if (remote) {
      delete remote.entries[path]
    }
    removeRemoteEntry(store, path, callback)
  }
}
