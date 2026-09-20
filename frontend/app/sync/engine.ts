import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { equalBytes } from '@noble/ciphers/utils.js'
import { reactive } from 'vue'
import { walletGrants, type WalletGrant } from '../db/schema'
import { getDomainKey, setRotatingKey, unwrapHeldGrants } from '../lib/session'
import { delay } from '../lib/shared'
import { decode } from './codec'
import { Connection, StreamClosedError, type OpenStream } from './connection'
import {
  KEY_TABLES,
  SyncLevel,
  syncTableList,
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from './registry'
import { createLocalStore, type LocalDb, type LocalStore } from './store'

export interface SyncEngineDeps {
  /**
   * Read on each use, since reconnecting to the worker holding the database replaces it and everything built on it
   */
  db: () => LocalDb
  pg: () => PGliteWithLive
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
const PEERS_QUERY = 'SELECT user_id FROM known_users WHERE NOT deleted'

/**
 * Keeps the local database and the server in step, with nothing asked of the app beyond ordinary writes to PGlite and saying which tables it needs
 *
 * Downloads: opens every demanded stream, plus always `wallet_grants_held` and `known_users`, and stores what arrives in any order. Each stream resumes from its own cursor
 *
 * Keys: held grants are unwrapped on start, whenever they arrive, and whenever the known user who issued one changes, and a stream whose rows are sealed under a domain key opens only once that key is held
 *
 * Uploads: every local write lands in the outbox by trigger. The engine opens whichever streams the outbox needs, demanded or not, and sends them level by level within each wallet, waiting for every acknowledgement before the next level
 *
 * Rotations: a wallet another session is rotating is refused as `unavailable`. Its streams stay closed and its rows queued until a new domain key arrives, since a row re-encrypted under that key would otherwise be skipped for good (docs/security-whitepaper.md, Section 8.3)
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
    /**
     * Wallets the server refused because another session is rotating them
     */
    locked: [] as string[],
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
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
   * `KEY_TABLES` that completed their initial sync since starting. Once all have, every key the `wallets` stream needs is unwrapped
   */
  private keysLive = new Set<SyncTableName>()
  /**
   * Wallets the server refused because another session is rotating them, with the domain key held when it did
   */
  private locked = new Map<string, Uint8Array | undefined>()
  /**
   * Wallets whose streams wait for `resync` to rewind their cursors
   */
  private resyncing = new Set<string>()
  private unsubscribe?: () => Promise<void>
  private rekeying: Promise<void> = Promise.resolve()
  private running?: Promise<void>
  private again = false
  private timer?: ReturnType<typeof setTimeout>
  private timerAt = 0

  constructor(private deps: SyncEngineDeps) {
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
   * Made again when the tab reconnects to the worker, since a store holds the database it was made with
   */
  private get store(): LocalStore {
    const db = this.deps.db()
    if (this.cachedStore?.db !== db) {
      this.cachedStore = { db, store: createLocalStore(db) }
    }
    return this.cachedStore.store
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
    // a grant dropped while this device was away is the only sign it has of a wallet deleted elsewhere
    await this.store.deleteWalletsLeftElsewhere(userId)
    // a rotation this device started seals under its new key, whatever the grants unwrap to
    for (const rotation of await this.store.rotations()) {
      setRotatingKey(rotation.walletId, rotation.domainKey)
    }
    // called with the current rows first, then on every change
    const [queued, peers] = await Promise.all([
      this.deps.pg().live.query<{
        table_name: string
        count: number
      }>(QUEUED_QUERY, [], (results) => this.onQueued(results.rows)),
      // the app writes a known user itself when it accepts a greeting link, so watching the table unwraps the grants they issued without waiting for the entry to come back from the server
      this.deps
        .pg()
        .live.query<{ user_id: string }>(PEERS_QUERY, [], (results) =>
          this.onKnownUsers(results.rows.map((peer) => peer.user_id)),
        ),
    ])
    if (this.userId !== userId) {
      await Promise.all([queued.unsubscribe(), peers.unsubscribe()])
      return
    }
    this.unsubscribe = async () => {
      await Promise.all([queued.unsubscribe(), peers.unsubscribe()])
    }
  }

  /**
   * Stop, and keep everything synced to this device
   */
  async stop() {
    this.userId = null
    this.keysLive.clear()
    this.locked.clear()
    this.updateLocked()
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
   * Rows of a wallet another session is rotating can't be uploaded until it completes, so they don't count
   *
   * @param walletIds The wallets to sync wallet tables of
   * @param timeout In ms
   * @throws If the engine isn't running, or it takes longer than `timeout`
   */
  async settle(
    tables: SyncTableName[],
    walletIds: string[] = [],
    timeout = SETTLE_TIMEOUT,
  ) {
    const source = `settle:${crypto.randomUUID()}`
    this.setDemand(source, tables, walletIds)
    try {
      const start = Date.now()
      while (!(await this.settled(tables, walletIds))) {
        if (Date.now() - start > timeout) {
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
      const exclude = table.scope === 'user' ? this.heldBackWallets() : []
      for (const domainId of table.scope === 'user' ? [userId] : walletIds) {
        if (this.connections.get(`${name}:${domainId}`)?.status !== 'live') {
          return false
        }
        if (
          (await this.store.queuedRows(table, domainId, 1, exclude)).length > 0
        ) {
          return false
        }
      }
    }
    return true
  }

  /**
   * Download every row of `walletId` again, deleted ones included, which a first sync leaves out. Streams of the wallet already open are reopened
   */
  async resync(walletId: string) {
    this.resyncing.add(walletId)
    try {
      const closing = [...this.connections].filter(
        ([, c]) => c.table.scope === 'wallet' && c.domainId === walletId,
      )
      for (const [key, connection] of closing) {
        connection.close()
        this.connections.delete(key)
      }
      // a message still being stored would move the cursor forward again
      await Promise.all(closing.map(([, c]) => c.closed))
      await this.store.rewindCursors(walletId)
    } finally {
      this.resyncing.delete(walletId)
      this.updateLive()
      this.schedule()
    }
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
    for (const name of KEY_TABLES) {
      add(syncTables[name], userId)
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
      (target.table.scope === 'wallet' &&
        this.resyncing.has(target.domainId)) ||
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
   *
   * Only once the held grants completed their initial sync, since one of them may carry a key rotated while this device was away
   */
  private readable(table: ClientSyncTable, domainId: string) {
    if (!table.wallet || !table.plaintext) {
      return true
    }
    if (!this.keysSynced()) {
      return false
    }
    // `wallets` spans every held wallet
    return (
      table.scope === 'user' ||
      (getDomainKey(domainId) !== undefined && !this.heldBack(domainId))
    )
  }

  private keysSynced() {
    return this.keysLive.size === KEY_TABLES.length
  }

  /**
   * Whether another session is rotating `walletId` and this device still holds the key it held when the server said so
   */
  private heldBack(walletId: string) {
    if (!this.locked.has(walletId)) {
      return false
    }
    const before = this.locked.get(walletId)
    const now = getDomainKey(walletId)
    return before === undefined || now === undefined
      ? before === now
      : equalBytes(before, now)
  }

  private heldBackWallets() {
    return [...this.locked.keys()].filter((walletId) => this.heldBack(walletId))
  }

  private markLocked(walletId: string) {
    if (!this.locked.has(walletId)) {
      this.locked.set(walletId, getDomainKey(walletId))
      this.updateLocked()
    }
  }

  /**
   * Stop holding `walletId` back, such as once this session holds the rotation flag
   */
  forgetLock(walletId: string) {
    if (this.locked.delete(walletId)) {
      this.updateLocked()
      this.schedule()
    }
  }

  /**
   * Unwrap the grants `userId` holds that `which` selects, against the known users stored
   */
  private async unwrap(userId: string, which: (grant: WalletGrant) => boolean) {
    const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
    await unwrapHeldGrants(
      grants.filter((grant) => grant.userId === userId && which(grant)),
      knownUsers,
    )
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
    const code = connection.error?.code
    if (connection.table.scope === 'wallet') {
      if (code === 'unavailable') {
        this.markLocked(connection.domainId)
      } else if (code === 'not_found') {
        void this.walletGone(connection.domainId)
      }
    }
    if (
      !connection.wasLive &&
      (code === 'permission_denied' || code === 'not_found')
    ) {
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
   * The server no longer has `walletId`, such as one deleted while this device was offline. Treated like revoked access: the grant held on it is dropped on this device, and its key forgotten
   */
  private async walletGone(walletId: string) {
    const userId = this.userId
    if (!userId) {
      return
    }
    try {
      await this.store.dropHeldGrant(userId, walletId)
      await this.unwrap(userId, (grant) => grant.walletId === walletId)
    } catch (err) {
      console.error(`Failed to drop the grant on gone wallet ${walletId}`, err)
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
        await this.upload(connection, [...unsettled, ...this.heldBackWallets()])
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
        const code =
          connection.wasLive && err instanceof StreamClosedError
            ? err.reason?.code
            : undefined
        if (
          code !== 'permission_denied' &&
          code !== 'invalid_argument' &&
          code !== 'unavailable'
        ) {
          return
        }
        if (rows.length > 1) {
          for (const row of rows) {
            this.suspects.add(suspectKey(row))
          }
          return
        }
        const row = rows[0]!
        this.suspects.delete(suspectKey(row))
        if (code === 'unavailable') {
          // refused only until the rotation completes, so it stays queued. a wallet stream's own wallet is marked by onClosed
          if (table.walletKey) {
            this.markLocked(row[table.walletKey] as string)
          }
          return
        }
        // TODO: surface refused rows in the UI rather than only the console
        console.error(
          `The server refused ${table.name} row ${row.id}, it won't be uploaded`,
          err,
        )
        await this.store.dropQueued(table, [row.id as string])
        return
      }

      for (const row of rows) {
        this.suspects.delete(suspectKey(row))
      }
      await this.store.unqueue(table, rows)
    }
  }

  private async onApplied(table: ClientSyncTable, rows: Row[]) {
    // a known-users row goes through the live query in `start` instead, which sees it however it was written
    if (rows.length === 0 || table.table !== walletGrants) {
      return
    }
    const ids = new Set(rows.map((row) => row.id))
    await this.rekey((grant) => ids.has(grant.id))
    if (this.userId && rows.some((row) => row.deleted)) {
      await this.store.deleteWalletsLeftElsewhere(this.userId)
    }
  }

  /**
   * Unwrap the grants these peers issued again, whether their entry arrived from a stream or the app just verified them
   */
  private onKnownUsers(userIds: string[]) {
    const peers = new Set(userIds)
    void this.rekey((grant) => peers.has(grant.grantedBy))
  }

  /**
   * Unwrap the grants `which` selects again, and open what their keys reach
   *
   * Waits for previous invocations to complete: unwrapping forgets a key before setting it again, so two conccurent runs would leave a row unreadable
   */
  private rekey(which: (grant: WalletGrant) => boolean): Promise<void> {
    this.rekeying = this.rekeying
      .then(() => this.rekeyGrants(which))
      .catch((err) => console.error('Failed to unwrap grants again', err))
    return this.rekeying
  }

  private async rekeyGrants(which: (grant: WalletGrant) => boolean) {
    const userId = this.userId
    if (!userId) {
      return
    }
    // the stored versions, which a stale received row doesn't replace
    const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
    const affected = grants.filter(
      (grant) => grant.userId === userId && which(grant),
    )
    if (affected.length === 0) {
      return
    }
    const before = new Map(
      affected.map((grant) => [grant.walletId, getDomainKey(grant.walletId)]),
    )
    await unwrapHeldGrants(affected, knownUsers)
    // the `wallets` stream skipped a wallet row re-encrypted under a key this device didn't hold yet
    const rotated = [...before]
      .filter(([walletId, key]) => {
        const now = getDomainKey(walletId)
        return key !== undefined && now !== undefined && !equalBytes(key, now)
      })
      .map(([walletId]) => walletId)
    // a new key may open a stream that was refused, or a wallet whose row was skipped
    this.refused.clear()
    if (this.keysSynced()) {
      void this.fetchWallets(rotated)
    }
    this.schedule()
  }

  private onLive(connection: Connection) {
    this.retries.delete(connection.key)
    this.updateLive()
    if (connection.table.scope === 'wallet') {
      this.forgetLock(connection.domainId)
    }
    const name = connection.table.name as SyncTableName
    if (KEY_TABLES.includes(name)) {
      this.keysLive.add(name)
      if (this.keysSynced()) {
        void this.fetchWallets()
        this.schedule()
      }
    }
  }

  /**
   * Fetch the wallets we hold a grant for but we don't have locally as well as `stale` ones for which the key was rotated
   *
   * The `wallets` stream can't deliver either: a wallet a new grant brings into reach hasn't changed itself, and a wallet row re-encrypted under a key we didn't hold yet was skipped
   */
  private async fetchWallets(stale: string[] = []) {
    if (!this.userId) {
      return
    }
    try {
      // ignore wallets for which we don't have a key yet. we will retry next time `fetchWallets` is called
      const ids = [
        ...new Set([
          ...(await this.store.missingWallets(this.userId)),
          ...stale,
        ]),
      ].filter((id) => getDomainKey(id))
      if (ids.length === 0) {
        return
      }
      const rows: Row[] = []
      for (const row of await this.deps.findWallets(ids)) {
        try {
          rows.push(await decode(syncTables.wallets, row))
        } catch (err) {
          console.error(`Skipping unreadable wallet ${row.id}`, err)
        }
      }
      await this.store.applyRemote(syncTables.wallets, rows)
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

  private updateLocked() {
    this.status.locked = [...this.locked.keys()]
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
