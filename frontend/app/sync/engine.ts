import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { reactive } from 'vue'
import { walletAccess, type WalletAccess } from '../db/schema'
import { getDomainKey, unwrapHeldGrants } from '../lib/session'
import { delay } from '../lib/shared'
import { decode } from './codec'
import { Connection, StreamClosedError, type OpenStream } from './connection'
import {
  SyncLevel,
  syncTableList,
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from './registry'
import { createLocalStore, type LocalDb, type LocalStore } from './store'

export interface SyncEngineDeps {
  db: LocalDb
  pg: PGliteWithLive
  open: OpenStream
  /**
   * `GET /api/wallets`, for the wallets a new grant brings into reach
   */
  findWallets: (ids: string[]) => Promise<Row[]>
  /**
   * First reconnection delay in ms, doubled on every failure after it
   */
  retryDelay?: number
}

interface Target {
  key: string
  table: ClientSyncTable
  domainId: string
}

interface Demand {
  tables: SyncTableName[]
  // the wallets to open wallet tables for
  walletIds: string[]
}

/**
 * In ms
 */
const DEBOUNCE = 100
/**
 * In ms
 */
const DEFAULT_RETRY_DELAY = 1000
/**
 * In ms
 */
const MAX_RETRY_DELAY = 30 * 1000
/**
 * A stream that stayed up at least this long, in ms, reconnects at once when it drops
 */
const STABLE_AFTER = 30 * 1000
/**
 * Rows per uploaded batch
 *
 * This limit is somewhat arbitrary and it's goal is to prevent sending gigantic messages through the websocket
 */
const UPLOAD_BATCH_SIZE = 200
/**
 * How often `settle` checks, in ms
 */
const SETTLE_INTERVAL = 100
/**
 * In ms
 */
const SETTLE_TIMEOUT = 30 * 1000

/**
 * Always open, since together they decide which domain keys are held: the grants, and the known users vouching for whoever issued them
 */
const KEY_TABLES: ClientSyncTable[] = [
  syncTables.wallet_access_held,
  syncTables.known_user,
]

const LEVELS = [...new Set(syncTableList.map((t) => t.level))].sort(
  (a, b) => a - b,
)
// every wallet stream needs the user's own grant stored on the server, which is uploaded below this level
const FIRST_WALLET_LEVEL = Math.min(
  ...syncTableList.filter((t) => t.scope === 'wallet').map((t) => t.level),
) as SyncLevel

// not made with drizzle as it is used with the live query system
const QUEUED_QUERY =
  'SELECT table_name, count(*)::int AS count FROM sync_outbox GROUP BY table_name'

/**
 * Keeps the local database and the server in step, with nothing asked of the app beyond ordinary writes to PGlite and saying which tables it needs
 *
 * Downloads: opens every demanded stream, plus always `wallet_access_held` and `known_user`, and stores what arrives in any order. Each stream resumes from its own cursor
 *
 * Keys: held grants are unwrapped on start, whenever they arrive, and whenever the known user who issued one changes, and a stream whose rows are sealed under a domain key opens only once that key is held
 *
 * Uploads: every local write lands in the outbox by trigger. The engine opens whichever streams the outbox needs, demanded or not, and sends them level by level within each wallet, waiting for every acknowledgement before the next level
 */
export class SyncEngine {
  readonly status = reactive({
    /**
     * Local rows waiting to be uploaded
     */
    pending: 0,
    /**
     * Streams that have completed their initial sync
     */
    live: 0,
  })
  private store: LocalStore
  private userId: string | null = null
  // undefined outside a browser
  private online = globalThis.navigator?.onLine ?? true
  private demands = new Map<string, Demand>()
  private connections = new Map<string, Connection>()
  private refused = new Set<string>()
  private retries = new Map<string, { attempts: number; at: number }>()
  /**
   * `${table}:${id}` of rows in a batch the server refused, resent one at a time
   */
  private suspects = new Set<string>()
  /**
   * outbox entries per SQL table name
   */
  private queued = new Map<string, number>()
  /**
   * `KEY_TABLES` that completed their initial sync since starting. Once all have, every key the `wallet` stream needs is unwrapped
   */
  private keysLive = new Set<ClientSyncTable>()
  private unsubscribe?: () => Promise<void>
  private running?: Promise<void>
  private again = false
  private timer?: ReturnType<typeof setTimeout>
  private timerAt = 0

  constructor(private deps: SyncEngineDeps) {
    this.store = createLocalStore(deps.db)
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.online = true
        this.retries.clear()
        this.schedule()
      })
      window.addEventListener('offline', () => {
        this.online = false
        this.schedule()
      })
    }
  }

  /**
   * Sync as `userId`, switching from whoever was syncing before
   */
  async start(userId: string) {
    if (this.userId === userId) {
      return
    }
    await this.stop()
    this.userId = userId
    // grants stored before this session are never delivered again
    await this.unwrap(userId, () => true)
    // called with the current counts first, then on every change
    const live = await this.deps.pg.live.query<{
      table_name: string
      count: number
    }>(QUEUED_QUERY, [], (results) => this.onQueued(results.rows))
    if (this.userId !== userId) {
      await live.unsubscribe()
      return
    }
    this.unsubscribe = () => live.unsubscribe()
  }

  /**
   * Stop, and keep everything synced to this device
   */
  async stop() {
    this.userId = null
    this.keysLive.clear()
    clearTimeout(this.timer)
    this.timer = undefined
    const unsubscribe = this.unsubscribe
    this.unsubscribe = undefined
    const connections = [...this.connections.values()]
    for (const connection of connections) {
      connection.close()
    }
    this.connections.clear()
    this.refused.clear()
    this.retries.clear()
    this.suspects.clear()
    await Promise.all([
      unsubscribe?.(),
      this.running,
      ...connections.map((c) => c.closed),
    ])
    this.updateLive()
  }

  /**
   * Stop, and delete everything synced to this device
   */
  async clear() {
    await this.stop()
    await this.store.clear()
  }

  /**
   * Store rows the server already holds, written outside a stream, as if a stream had delivered them
   */
  async applyRemote(name: SyncTableName, rows: Row[]) {
    const table = syncTables[name]
    await this.store.applyRemote(table, rows)
    await this.onApplied(table, rows)
  }

  /**
   * Hold `tables` open until each has completed its initial sync and uploaded everything queued for it, for an operation that needs a complete local copy
   *
   * @param walletIds The wallets to sync wallet tables of
   * @throws If the engine isn't running, or it takes longer than `SETTLE_TIMEOUT`
   */
  async settle(tables: SyncTableName[], walletIds: string[] = []) {
    const source = `settle:${crypto.randomUUID()}`
    this.setDemand(source, tables, walletIds)
    try {
      const start = Date.now()
      while (!(await this.settled(tables, walletIds))) {
        if (Date.now() - start > SETTLE_TIMEOUT) {
          throw new Error(`Timed out syncing ${tables.join(', ')}`)
        }
        await delay(SETTLE_INTERVAL)
      }
    } finally {
      this.setDemand(source, [])
    }
  }

  private async settled(tables: SyncTableName[], walletIds: string[]) {
    const userId = this.userId
    if (!userId) {
      throw new Error('Not syncing')
    }
    for (const name of tables) {
      const table = syncTables[name]
      for (const domainId of table.scope === 'user' ? [userId] : walletIds) {
        if (this.connections.get(`${name}:${domainId}`)?.status !== 'live') {
          return false
        }
        if ((await this.store.queuedRows(table, domainId, 1, [])).length > 0) {
          return false
        }
      }
    }
    return true
  }

  /**
   * Set the streams that `source` requires. Schedules a "pass" to diffs the result against what is open, so streams still needed stay open and the rest close
   *
   * @param source Who needs them, such as the router, so several can hold streams at once
   * @param tables Nothing to clear the demand
   * @param walletIds The wallets to open wallet tables for
   */
  setDemand(source: string, tables: SyncTableName[], walletIds: string[] = []) {
    if (tables.length === 0) {
      this.demands.delete(source)
    } else {
      this.demands.set(source, { tables, walletIds })
    }
    this.schedule()
  }

  private schedule(delay = DEBOUNCE) {
    const at = Date.now() + delay
    if (this.timer && this.timerAt <= at) {
      return
    }
    clearTimeout(this.timer)
    this.timerAt = at
    this.timer = setTimeout(() => {
      this.timer = undefined
      void this.reconcile()
    }, delay)
  }

  private reconcile(): Promise<void> {
    if (this.running) {
      this.again = true
      return this.running
    }
    this.running = (async () => {
      try {
        do {
          this.again = false
          await this.pass()
        } while (this.again)
      } catch (err) {
        console.error('Sync failed', err)
        this.schedule(MAX_RETRY_DELAY)
      } finally {
        this.running = undefined
      }
    })()
    return this.running
  }

  /**
   * Open the streams that are wanted, close the others, and upload what is queued, level by level
   */
  private async pass() {
    const userId = this.userId
    const wanted = userId && this.online ? await this.wanted(userId) : new Map()

    for (const [key, connection] of this.connections) {
      if (
        !wanted.has(key) ||
        !this.readable(connection.table, connection.domainId)
      ) {
        connection.close()
        this.connections.delete(key)
      }
    }
    for (const key of this.retries.keys()) {
      if (!wanted.has(key)) {
        this.retries.delete(key)
      }
    }

    // wallets with rows still waiting at a level below the current one
    const unsettled = new Set<string>()
    let unclaimed = new Set<string>()
    for (const level of LEVELS) {
      if (level === FIRST_WALLET_LEVEL) {
        unclaimed = new Set(unsettled)
      }
      const targets = [...wanted.values()].filter(
        (target) => target.table.level === level,
      )
      for (const target of targets) {
        if (target.table.scope === 'wallet' && unclaimed.has(target.domainId)) {
          continue
        }
        this.connect(target)
      }
      const waiting = await Promise.all(
        targets.map((target) => this.flush(target, unsettled)),
      )
      for (const wallet of waiting.flat()) {
        unsettled.add(wallet)
      }
    }

    this.updateLive()
    this.wakeForNextChange()
  }

  private async wanted(userId: string) {
    const wanted = new Map<string, Target>()
    const add = (table: ClientSyncTable, domainId: string) => {
      const key = `${table.name}:${domainId}`
      wanted.set(key, { key, table, domainId })
    }

    // grants decide which wallets can be reached, and bring in newly shared ones
    for (const table of KEY_TABLES) {
      add(table, userId)
    }

    for (const { tables, walletIds } of this.demands.values()) {
      for (const name of tables) {
        const table = syncTables[name]
        for (const domainId of table.scope === 'user' ? [userId] : walletIds) {
          add(table, domainId)
        }
      }
    }

    // a local write is uploaded whichever page made it
    for (const table of syncTableList) {
      if (!this.queued.get(table.sqlName)) {
        continue
      }
      for (const domainId of await this.store.queuedDomains(table)) {
        if (table.scope === 'wallet' || domainId === userId) {
          add(table, domainId)
        }
      }
    }
    return wanted
  }

  private connect(target: Target) {
    const { key } = target
    if (
      // a pass still running when the engine stopped
      !this.userId ||
      this.connections.has(key) ||
      this.refused.has(key) ||
      (this.retries.get(key)?.at ?? 0) > Date.now() ||
      !this.readable(target.table, target.domainId)
    ) {
      return
    }
    const connection = new Connection(key, target.table, target.domainId, {
      open: this.deps.open,
      store: this.store,
      onApplied: (c, rows) => this.onApplied(c.table, rows),
      onLive: (c) => this.onLive(c),
    })
    const openedAt = Date.now()
    this.connections.set(key, connection)
    void connection.closed.then(() => this.onClosed(connection, openedAt))
  }

  /**
   * Whether the key `table`'s rows are sealed under is held, since a row that can't be opened is skipped and the stream's cursor moves past it
   */
  private readable(table: ClientSyncTable, domainId: string) {
    if (!table.wallet || !table.plaintext) {
      return true
    }
    // `wallet` spans every held wallet
    return table.scope === 'wallet'
      ? getDomainKey(domainId) !== undefined
      : this.keysSynced()
  }

  private keysSynced() {
    return this.keysLive.size === KEY_TABLES.length
  }

  /**
   * Unwrap the grants `userId` holds that `which` selects, against the known users stored
   */
  private async unwrap(
    userId: string,
    which: (grant: WalletAccess) => boolean,
  ) {
    const [grants, knownUsers] = await Promise.all([
      this.store.heldGrants(userId),
      this.store.knownUsers(userId),
    ])
    await unwrapHeldGrants(grants.filter(which), knownUsers)
  }

  private onClosed(connection: Connection, openedAt: number) {
    const { key } = connection
    if (this.connections.get(key) === connection) {
      this.connections.delete(key)
    }
    this.updateLive()
    if (connection.stopped) {
      return
    }
    if (!connection.wasLive && connection.error?.code === 'permission_denied') {
      // retried once grants change, see onApplied
      this.refused.add(key)
    } else {
      const attempts =
        Date.now() - openedAt > STABLE_AFTER
          ? 0
          : (this.retries.get(key)?.attempts ?? 0) + 1
      const base = this.deps.retryDelay ?? DEFAULT_RETRY_DELAY
      const delay =
        attempts === 0
          ? 0
          : Math.min(MAX_RETRY_DELAY, base * 2 ** (attempts - 1)) *
            (0.5 + Math.random() / 2)
      this.retries.set(key, { attempts, at: Date.now() + delay })
    }
    this.schedule()
  }

  /**
   * Upload what `target` has queued, unless a lower level of its wallet is still waiting
   *
   * @returns The wallets with rows of `target` still waiting afterwards
   */
  private async flush(
    target: Target,
    unsettled: Set<string>,
  ): Promise<string[]> {
    const { table, domainId } = target
    if (!this.queued.get(table.sqlName)) {
      return []
    }
    const connection = this.connections.get(target.key)
    const blocked = table.scope === 'wallet' && unsettled.has(domainId)
    if (connection && connection.status !== 'closed' && !blocked) {
      try {
        await this.upload(connection, [...unsettled])
      } catch (err) {
        console.error(`Failed to upload to ${target.key}`, err)
      }
    }
    return this.store.queuedWallets(table, domainId)
  }

  private async upload(connection: Connection, excludeWallets: string[]) {
    const { table, domainId } = connection
    const suspectKey = (row: Row) => `${table.sqlName}:${row.id}`

    while (connection.status !== 'closed') {
      let rows = await this.store.queuedRows(
        table,
        domainId,
        UPLOAD_BATCH_SIZE,
        excludeWallets,
      )
      if (rows.length === 0) {
        return
      }
      // a batch the server refused is resent one row at a time, to find the rows it refuses
      const suspect = rows.find((row) => this.suspects.has(suspectKey(row)))
      if (suspect) {
        rows = [suspect]
      }

      try {
        await connection.upload(rows)
      } catch (err) {
        const refused =
          connection.wasLive &&
          err instanceof StreamClosedError &&
          (err.reason?.code === 'permission_denied' ||
            err.reason?.code === 'invalid_argument')
        if (!refused) {
          return
        }
        if (rows.length > 1) {
          for (const row of rows) {
            this.suspects.add(suspectKey(row))
          }
          return
        }
        // TODO: surface refused rows in the UI rather than only the console
        console.error(
          `The server refused ${table.name} row ${rows[0]!.id}, it won't be uploaded`,
          err.reason,
        )
        this.suspects.delete(suspectKey(rows[0]!))
        await this.store.dropQueued(table, [rows[0]!.id as string])
        return
      }

      for (const row of rows) {
        this.suspects.delete(suspectKey(row))
      }
      await this.store.unqueue(table, rows)
    }
  }

  private async onApplied(table: ClientSyncTable, rows: Row[]) {
    const userId = this.userId
    if (rows.length === 0 || !userId) {
      return
    }
    // the stored versions, which a stale received row doesn't replace
    if (table.table === walletAccess) {
      const ids = new Set(rows.map((row) => row.id))
      await this.unwrap(userId, (grant) => ids.has(grant.id))
    } else if (table === syncTables.known_user) {
      const peers = new Set(rows.map((row) => row.userId))
      await this.unwrap(userId, (grant) => peers.has(grant.grantedBy))
    } else {
      return
    }
    // a new key may open a stream that was refused, or a wallet whose row was skipped
    this.refused.clear()
    if (this.keysSynced()) {
      void this.fetchMissingWallets()
    }
    this.schedule()
  }

  private onLive(connection: Connection) {
    this.retries.delete(connection.key)
    this.updateLive()
    if (KEY_TABLES.includes(connection.table)) {
      this.keysLive.add(connection.table)
      if (this.keysSynced()) {
        void this.fetchMissingWallets()
        this.schedule()
      }
    }
  }

  /**
   * Fetch all missing wallets, based on grants stored locally for which we don't have a wallet locally
   *
   * The sync engine can't automatically fetch them from the stream: once we get a grant, it syncs down, but the wallet itself hasn't changed, so it doesn't get syned down
   */
  private async fetchMissingWallets() {
    if (!this.userId) {
      return
    }
    try {
      // ignore wallets for which we don't have a key yet. we will retry next time `fetchMissingWallets` is called
      const ids = (await this.store.missingWallets(this.userId)).filter((id) =>
        getDomainKey(id),
      )
      if (ids.length === 0) {
        return
      }
      const rows: Row[] = []
      for (const row of await this.deps.findWallets(ids)) {
        try {
          rows.push(await decode(syncTables.wallet, row))
        } catch (err) {
          console.error(`Skipping unreadable wallet ${row.id}`, err)
        }
      }
      await this.store.applyRemote(syncTables.wallet, rows)
    } catch (err) {
      console.error('Failed to fetch newly granted wallets', err)
    }
  }

  private onQueued(rows: { table_name: string; count: number }[]) {
    this.queued = new Map(rows.map((r) => [r.table_name, r.count]))
    this.status.pending = rows.reduce((sum, r) => sum + r.count, 0)
    this.schedule()
  }

  private updateLive() {
    this.status.live = [...this.connections.values()].filter(
      (c) => c.status === 'live',
    ).length
  }

  // retries reconnect on a timer, since nothing else would trigger a pass
  private wakeForNextChange() {
    const now = Date.now()
    const wakes = [...this.retries.values()]
      .map((r) => r.at)
      .filter((at) => at > now)
    if (wakes.length > 0) {
      this.schedule(Math.min(...wakes) - now + 1)
    }
  }
}
