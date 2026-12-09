import type { PGliteInterface, Results } from '@electric-sql/pglite'

/**
 * Connection the live queries run on: `exec` and `listen` of PGlite or a `PGliteWorker`
 */
type Connection = Pick<PGliteInterface, 'exec' | 'listen' | 'closed'> & {
  isLeader?: boolean
}

/**
 * How many unused live queries we keep, so going back to a page doesn't build its queries again
 *
 * Enough for the home page and every page of one wallet
 */
export const UNUSED_LIVE_QUERIES = 24

/**
 * Receivers of a live query's results
 */
export interface LiveListener {
  /**
   * Called with the query's rows and column names, both in order. Called again on every change
   */
  rows: (rows: Record<string, unknown>[], columns: string[]) => void
  /**
   * Called once if the query can't be built. No rows follow
   */
  failed: (err: unknown) => void
}

/**
 * Use of a live query. Release it when it is no longer shown
 */
export interface LiveLease {
  release: () => void
}

/**
 * Live query in the leader's database: a temporary view of the query, and a temporary table holding its rows as last read
 *
 * A refresh reads the view, swaps it into the table, and returns only the rows that changed. Each row also carries the key of the row before it, so we rebuild the order from the changes alone
 */
interface Entry {
  id: string
  key: string
  listeners: Set<LiveListener>
  /**
   * True once built and listened to
   */
  ready: boolean
  /**
   * Rows by key, each with `__after__`, the key of the row before it
   */
  rows: Map<unknown, Record<string, unknown>>
  columns: string[]
  /**
   * Refresh waiting to start. A notification arriving meanwhile is covered by it
   */
  queued: Promise<void> | undefined
  /**
   * Resolves once the last requested refresh settled
   */
  last: Promise<void>
  /**
   * When the last listener left. The oldest unused queries are dropped first
   */
  unusedSince: number
}

/**
 * Live queries of one connection and leader. The views live in the leader's database, so a new leader starts empty
 */
interface Cache {
  connection: Connection
  epoch: number
  entries: Map<string, Entry>
  /**
   * Notification channels by name, with the entries each one refreshes
   */
  channels: Map<string, Channel>
  unlisten: (() => Promise<void>)[]
}

interface Channel {
  entries: Set<Entry>
  listening: Promise<void>
  /**
   * True once the LISTEN ran. A view built after it misses no change
   */
  listened: boolean
}

interface Table {
  schema_oid: number
  table_oid: number
  table_name: string
}

let cache: Cache | undefined

function cacheFor(connection: Connection, epoch: number): Cache {
  if (cache?.connection !== connection || cache.epoch !== epoch) {
    // the views went with the old leader or the closed connection
    // unlistening still removes our callbacks from this tab
    for (const unlisten of cache?.unlisten ?? []) {
      unlisten().catch(() => {})
    }
    cache = {
      connection,
      epoch,
      entries: new Map(),
      channels: new Map(),
      unlisten: [],
    }
  }
  return cache
}

/**
 * Follow the rows of a query
 *
 * Identical queries share one view. An unused query stays built and refreshes nothing, so using it again costs one refresh instead of a build
 *
 * @param sql Query, with its params already inlined, see `inlineParams`
 * @param key Name of the column identifying a row
 */
export function subscribeLive(
  connection: Connection,
  epoch: number,
  sql: string,
  key: string,
  listener: LiveListener,
): LiveLease {
  const owner = cacheFor(connection, epoch)
  const cacheKey = `${key}\u0000${sql}`
  let entry = owner.entries.get(cacheKey)
  if (!entry) {
    entry = build(owner, sql, key)
    owner.entries.set(cacheKey, entry)
  } else if (entry.ready && entry.listeners.size > 0) {
    // the other listeners keep it up to date
    listener.rows(ordered(entry), entry.columns)
  } else if (entry.ready) {
    // it missed every change while unused, and a query reading the time changes without any write
    void refresh(owner, entry)
  }
  entry.listeners.add(listener)
  const used = entry
  return {
    release() {
      used.listeners.delete(listener)
      if (used.listeners.size === 0) {
        used.unusedSince = performance.now()
        scheduleEviction()
      }
    },
  }
}

/**
 * Build the view of a query, then give its rows to the listeners
 */
function build(owner: Cache, sql: string, key: string): Entry {
  const id = crypto.randomUUID().replaceAll('-', '')
  const entry: Entry = {
    id,
    key,
    listeners: new Set(),
    ready: false,
    rows: new Map(),
    columns: [],
    queued: undefined,
    last: Promise.resolve(),
    unusedSince: 0,
  }
  const view = `nt1_live_${id}`
  void (async () => {
    const listened = new Set(
      [...owner.channels]
        .filter(([, channel]) => channel.listened)
        .map(([name]) => name),
    )
    let channels: string[]
    try {
      // one message. Postgres runs it as one transaction, so a failure leaves nothing behind
      const results = await owner.connection.exec(`
        CREATE TEMP VIEW ${view} AS ${sql};
        CREATE TEMP TABLE ${view}_state AS SELECT LAG("${key}") OVER () AS __after__, * FROM ${view} WITH NO DATA;
        ${TABLES_OF_VIEW.replace('$1', `'${view}'`)};
        ${refreshSql(entry)};
      `)
      const changes = results[3]!
      entry.columns = changes.fields
        .map((field) => field.name)
        .filter((name) => name !== '__op__' && name !== '__after__')
      apply(entry, changes)
      if (cache !== owner) {
        // the leader or the connection changed meanwhile, and the view went with it
        return
      }
      channels = await listen(owner, entry, results[2]!.rows as Table[])
    } catch (err) {
      fail(owner, entry, err)
      return
    }
    entry.ready = true
    if (entry.listeners.size === 0) {
      // released while being built
      scheduleEviction()
    }
    if (channels.some((name) => !listened.has(name))) {
      // a write between the build and the LISTEN would have gone unnoticed
      await refresh(owner, entry)
    } else {
      publish(entry)
    }
  })()
  return entry
}

/**
 * Refresh the entry on every change to its tables
 *
 * @returns Names of the tables' channels
 */
async function listen(
  owner: Cache,
  entry: Entry,
  tables: Table[],
): Promise<string[]> {
  const names = tables.map(({ schema_oid, table_oid, table_name }) => {
    // same names as PGlite's own live queries, so the engine's live queries share the trigger and the channel
    const name = `table_change__${schema_oid}__${table_oid}`
    let channel = owner.channels.get(name)
    if (!channel) {
      channel = watchTable(
        owner,
        name,
        `${schema_oid}_${table_oid}`,
        table_name,
      )
      owner.channels.set(name, channel)
    }
    channel.entries.add(entry)
    return name
  })
  await Promise.all(names.map((name) => owner.channels.get(name)!.listening))
  return names
}

/**
 * Add a notification trigger to a table, and listen to its channel
 */
function watchTable(
  owner: Cache,
  name: string,
  suffix: string,
  table: string,
): Channel {
  const channel: Channel = {
    entries: new Set(),
    listened: false,
    listening: Promise.resolve(),
  }
  channel.listening = (async () => {
    try {
      await owner.connection.exec(`
        CREATE OR REPLACE FUNCTION "_notify_${suffix}"() RETURNS TRIGGER AS $$
        BEGIN
          PERFORM pg_notify('${name}', '');
          RETURN NULL;
        END;
        $$ LANGUAGE plpgsql;
        CREATE OR REPLACE TRIGGER "_notify_trigger_${suffix}"
        AFTER INSERT OR UPDATE OR DELETE ON ${table}
        FOR EACH STATEMENT EXECUTE FUNCTION "_notify_${suffix}"();
      `)
      owner.unlisten.push(
        await owner.connection.listen(`"${name}"`, () => {
          for (const entry of channel.entries) {
            // an unused entry catches up when it is used again
            if (entry.listeners.size > 0) {
              void refresh(owner, entry)
            }
          }
        }),
      )
      channel.listened = true
    } catch (err) {
      // the next entry on this table tries again
      owner.channels.delete(name)
      throw err
    }
  })()
  return channel
}

/**
 * Read the view again and give the listeners its rows. Runs one refresh at a time, and at most one more after it
 */
function refresh(owner: Cache, entry: Entry): Promise<void> {
  if (!entry.queued) {
    entry.queued = entry.last.then(async () => {
      entry.queued = undefined
      const [changes] = await owner.connection.exec(refreshSql(entry))
      apply(entry, changes!)
      publish(entry)
    })
    entry.last = entry.queued.catch((err) => fail(owner, entry, err))
  }
  return entry.last
}

/**
 * Statement swapping the view's rows into the state table, returning the rows that are new or changed in full, and the deleted ones
 */
function refreshSql(entry: Entry) {
  const view = `nt1_live_${entry.id}`
  const key = `"${entry.key}"`
  return `
    WITH curr AS MATERIALIZED (SELECT LAG(${key}) OVER () AS __after__, * FROM ${view}),
    prev AS (DELETE FROM ${view}_state RETURNING *),
    saved AS (INSERT INTO ${view}_state SELECT * FROM curr)
    SELECT 'set' AS __op__, curr.* FROM curr LEFT JOIN prev ON prev.${key} = curr.${key}
      WHERE prev.${key} IS NULL OR curr IS DISTINCT FROM prev
    UNION ALL
    SELECT 'delete', prev.* FROM prev LEFT JOIN curr ON curr.${key} = prev.${key}
      WHERE curr.${key} IS NULL
  `
}

/**
 * Apply the changes a refresh returned to the entry's rows
 */
function apply(entry: Entry, changes: Results) {
  for (const change of changes.rows as Record<string, unknown>[]) {
    const { __op__: op, ...row } = change
    if (op === 'delete') {
      entry.rows.delete(row[entry.key])
    } else {
      entry.rows.set(row[entry.key], row)
    }
  }
}

function publish(entry: Entry) {
  if (entry.listeners.size === 0) {
    return
  }
  const rows = ordered(entry)
  for (const listener of entry.listeners) {
    listener.rows(rows, entry.columns)
  }
}

/**
 * Rows in the order of the query, without `__after__`
 */
function ordered(entry: Entry): Record<string, unknown>[] {
  const next = new Map<unknown, Record<string, unknown>>()
  for (const row of entry.rows.values()) {
    next.set(row.__after__, row)
  }
  const rows: Record<string, unknown>[] = []
  let row = next.get(null)
  while (row && rows.length < entry.rows.size) {
    const { __after__, ...values } = row
    rows.push(values)
    row = next.get(row[entry.key])
  }
  return rows
}

/**
 * Give up on an entry: drop what it created, and tell its listeners no rows will come
 */
function fail(owner: Cache, entry: Entry, err: unknown) {
  forget(owner, entry)
  drop(owner, [entry])
  for (const listener of entry.listeners) {
    listener.failed(err)
  }
}

/**
 * Drop the views and tables of entries, in one message. Some may not exist, such as those of a failed build
 */
function drop(owner: Cache, entries: Entry[]) {
  if (owner.connection.closed) {
    return
  }
  owner.connection
    .exec(
      entries
        .map(
          ({ id }) =>
            `DROP VIEW IF EXISTS nt1_live_${id}; DROP TABLE IF EXISTS nt1_live_${id}_state;`,
        )
        .join('\n'),
    )
    .catch((err) => console.warn('Failed to drop live queries', err))
}

function forget(owner: Cache, entry: Entry) {
  for (const [key, cached] of owner.entries) {
    if (cached === entry) {
      owner.entries.delete(key)
    }
  }
  for (const channel of owner.channels.values()) {
    channel.entries.delete(entry)
  }
}

let evicting = false

/**
 * Drop the unused queries past `UNUSED_LIVE_QUERIES` once the page is idle
 *
 * The worker answers in order, so by then the queries of the page just shown are ahead of the drops
 */
function scheduleEviction() {
  if (evicting) {
    return
  }
  evicting = true
  const idle = globalThis.requestIdleCallback ?? ((run) => setTimeout(run))
  idle(
    () => {
      evicting = false
      evict(UNUSED_LIVE_QUERIES)
    },
    { timeout: 2000 },
  )
}

/**
 * Drop the unused queries past the `keep` most recently used
 */
function evict(keep: number) {
  const owner = cache
  if (!owner) {
    return
  }
  const unused = [...owner.entries.values()]
    .filter((entry) => entry.ready && entry.listeners.size === 0)
    .sort((a, b) => b.unusedSince - a.unusedSince)
    .slice(keep)
  if (unused.length === 0) {
    return
  }
  for (const entry of unused) {
    forget(owner, entry)
  }
  drop(owner, unused)
}

// a tab that isn't the leader keeps its views in the leader's database, where they would outlive the tab if it closed
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'hidden' &&
      cache &&
      !cache.connection.isLeader
    ) {
      evict(0)
    }
  })
}

/**
 * Write the params into a query as Postgres literals, since a view can't take params
 *
 * An untyped literal gets its type from where it stands, like a param
 */
export function inlineParams(sql: string, params: unknown[]): string {
  return sql.replace(/\$(\d+)/g, (_, index: string) =>
    literal(params[Number(index) - 1]),
  )
}

function literal(value: unknown): string {
  if (value === null || value === undefined) {
    return 'NULL'
  }
  if (value instanceof Date) {
    return quote(value.toISOString())
  }
  if (value instanceof Uint8Array) {
    const hex = Array.from(value, (byte) => byte.toString(16).padStart(2, '0'))
    return quote(`\\x${hex.join('')}`)
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    typeof value === 'boolean'
  ) {
    return quote(String(value))
  }
  throw new Error(`A live query can't take a param of type ${typeof value}`)
}

// standard_conforming_strings is on, so only quotes need escaping
function quote(text: string) {
  return `'${text.replaceAll("'", "''")}'`
}

/**
 * Tables a view reads, through the views it reads. From PGlite's live queries
 */
const TABLES_OF_VIEW = `
  WITH RECURSIVE view_dependencies AS (
    SELECT DISTINCT cl.relname AS dependent_name, cl.oid AS dependent_oid, n.oid AS schema_oid, cl.relkind = 'v' AS is_view
    FROM pg_rewrite r
    JOIN pg_depend d ON r.oid = d.objid
    JOIN pg_class cl ON d.refobjid = cl.oid
    JOIN pg_namespace n ON cl.relnamespace = n.oid
    WHERE r.ev_class = (SELECT oid FROM pg_class WHERE relname = $1 AND relkind = 'v') AND d.deptype = 'n'
    UNION ALL
    SELECT DISTINCT cl.relname, cl.oid, n.oid, cl.relkind = 'v'
    FROM view_dependencies vd
    JOIN pg_rewrite r ON vd.dependent_name = (SELECT relname FROM pg_class WHERE oid = r.ev_class AND relkind = 'v')
    JOIN pg_depend d ON r.oid = d.objid
    JOIN pg_class cl ON d.refobjid = cl.oid
    JOIN pg_namespace n ON cl.relnamespace = n.oid
    WHERE d.deptype = 'n'
  )
  SELECT DISTINCT dependent_oid AS table_oid, schema_oid, dependent_oid::regclass::text AS table_name FROM view_dependencies WHERE NOT is_view
`
