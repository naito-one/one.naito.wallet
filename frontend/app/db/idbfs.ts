import type { PGlite } from '@electric-sql/pglite'

type Callback = (err: unknown) => void

type Entries = Record<string, { timestamp: Date }>

/**
 * Timestamps of the files stored in IndexedDB, keyed by path
 */
interface RemoteSet {
  type: 'remote'
  db: IDBDatabase
  entries: Entries
}

/**
 * Timestamps of the files in memory, keyed by path
 */
interface LocalSet {
  type: 'local'
  entries: Entries
}

interface Mount {
  mountpoint: string
}

/**
 * The functions of Emscripten's IDBFS we replace. PGlite doesn't document them. Emscripten defines them in `src/lib/libidbfs.js`
 */
interface IdbfsInternals {
  syncfs: (mount: Mount, populate: boolean, callback: Callback) => void
  getLocalSet: (
    mount: Mount,
    callback: (err: unknown, set?: LocalSet) => void,
  ) => void
  getRemoteSet: (
    mount: Mount,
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
 * Returns true if `path` is a file of a temporary table, such as one a live query creates. Postgres deletes these files when it starts, so we never store them
 */
function temporary(path: string): boolean {
  return /\/base\/\d+\/t\d+_\d+/.test(path)
}

/**
 * Make the flushes of a PGlite stored in IndexedDB skip the work that finds nothing to write
 *
 * Without this, every flush reads the timestamp of every file back from IndexedDB and of every file in memory, about 3000 of each, and PGlite flushes after reads too. We read IndexedDB once and keep it up to date, since we are its only writer, and we read again only the files changed since the last flush
 */
export function skipUnchangedFlushes(pg: PGlite) {
  const fs = pg.Module.FS
  const idbfs = pg.Module.IDBFS as unknown as IdbfsInternals
  // undefined until we see a first change. if PGlite stops going through these calls, we never skip a flush
  let changed: boolean | undefined
  let remote: RemoteSet | undefined
  // undefined until a first walk over every file
  let local: Entries | undefined
  // changed since `local` was last brought up to date, with their parent folders, whose timestamps change too
  const touched = new Set<string>()

  const absolute = (path: string) => {
    const parts: string[] = []
    const joined = path.startsWith('/') ? path : `${fs.cwd()}/${path}`
    for (const part of joined.split('/')) {
      if (part === '..') {
        parts.pop()
      } else if (part !== '' && part !== '.') {
        parts.push(part)
      }
    }
    return `/${parts.join('/')}`
  }
  const touch = (...paths: string[]) => {
    changed = true
    for (const path of paths) {
      const full = absolute(path)
      touched.add(full)
      touched.add(full.slice(0, full.lastIndexOf('/')) || '/')
    }
  }
  /**
   * Drop the entry of `path` and those under it
   */
  const forget = (entries: Entries, path: string) => {
    delete entries[path]
    for (const key of Object.keys(entries)) {
      if (key.startsWith(`${path}/`)) {
        delete entries[key]
      }
    }
  }
  const pathOf = (node: unknown) => fs.getPath(node as never)
  // PGlite's types don't declare `getStreamChecked`. Emscripten's FS has it
  const streams = fs as unknown as {
    getStreamChecked(fd: number): { node: unknown }
  }

  // every file system call that changes a file's content or timestamp, or adds or removes a file, by how it names the file
  const calls: Record<string, (...args: never[]) => string[]> = {
    write: (stream: { node: unknown }) => [pathOf(stream.node)],
    msync: (stream: { node: unknown }) => [pathOf(stream.node)],
    // `ftruncate` calls it with a node
    truncate: (path: unknown) => [
      typeof path === 'string' ? path : pathOf(path),
    ],
    ftruncate: (fd: number) => [pathOf(streams.getStreamChecked(fd).node)],
    mknod: (path: string) => [path],
    mkdir: (path: string) => [path],
    symlink: (_target: string, path: string) => [path],
    rename: (from: string, to: string) => {
      // a folder moved onto an empty one brings files `local` doesn't list
      if (local) {
        forget(local, absolute(to))
      }
      return [from, to]
    },
    unlink: (path: string) => [path],
    rmdir: (path: string) => [path],
    utime: (path: string) => [path],
  }
  for (const [name, paths] of Object.entries(calls)) {
    const call = fs[name as keyof typeof fs] as (...args: unknown[]) => unknown
    ;(fs as Record<string, unknown>)[name] = (...args: unknown[]) => {
      // read before the call, which may rename or remove the file
      const before = paths(...(args as never[]))
      try {
        return call.apply(fs, args)
      } finally {
        touch(...before)
      }
    }
  }

  /**
   * Bring the entry of `path` up to date, and those under it when it appeared or vanished
   */
  const update = (entries: Entries, mountpoint: string, path: string) => {
    if (!path.startsWith(`${mountpoint}/`) || temporary(path)) {
      return
    }
    let stat: { mode: number; mtime: Date }
    try {
      stat = fs.stat(path)
    } catch {
      forget(entries, path)
      return
    }
    const appeared = !(path in entries)
    entries[path] = { timestamp: stat.mtime }
    if (appeared && fs.isDir(stat.mode)) {
      for (const name of fs.readdir(path)) {
        if (name !== '.' && name !== '..') {
          update(entries, mountpoint, `${path}/${name}`)
        }
      }
    }
  }

  const {
    syncfs,
    getLocalSet,
    getRemoteSet,
    storeRemoteEntry,
    removeRemoteEntry,
  } = idbfs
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
  idbfs.getLocalSet = (mount, callback) => {
    if (local) {
      for (const path of touched) {
        update(local, mount.mountpoint, path)
      }
      touched.clear()
      return callback(null, { type: 'local', entries: local })
    }
    getLocalSet(mount, (err, set) => {
      if (set) {
        for (const path of Object.keys(set.entries)) {
          if (temporary(path)) {
            delete set.entries[path]
          }
        }
        local = set.entries
        touched.clear()
      }
      callback(err, set)
    })
  }
  // the callbacks of flushes waiting for the walk over IndexedDB that is running
  let reading: ((err: unknown, set?: RemoteSet) => void)[] | undefined
  idbfs.getRemoteSet = (mount, callback) => {
    if (remote) {
      return callback(null, remote)
    }
    if (reading) {
      reading.push(callback)
      return
    }
    reading = [callback]
    getRemoteSet(mount, (err, set) => {
      remote = set
      const callbacks = reading!
      reading = undefined
      for (const waiting of callbacks) {
        waiting(err, set)
      }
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

/**
 * Returns true if IndexedDB holds the database PGlite keeps in `idb://<dataDir>`
 *
 * PGlite mounts IDBFS at `/pglite/<dataDir>`. That path is the name of the IndexedDB database, and the prefix of each file's key. A first boot that stopped early leaves the database without `PG_VERSION`
 */
export function hasDatabase(dataDir: string): Promise<boolean> {
  const mountpoint = `/pglite/${dataDir}`
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(mountpoint)
    // the database doesn't exist. we abort, so looking doesn't create it
    request.onupgradeneeded = () => request.transaction!.abort()
    request.onerror = () => {
      if (request.error?.name === 'AbortError') {
        resolve(false)
      } else {
        reject(request.error)
      }
    }
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('FILE_DATA')) {
        db.close()
        resolve(false)
        return
      }
      const counted = db
        .transaction('FILE_DATA')
        .objectStore('FILE_DATA')
        .count(`${mountpoint}/PG_VERSION`)
      counted.onsuccess = () => {
        db.close()
        resolve(counted.result > 0)
      }
      counted.onerror = () => {
        db.close()
        reject(counted.error)
      }
    }
  })
}
