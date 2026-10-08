import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { reactive, watch } from 'vue'
import {
  walletGrants,
  type SyncUndecoded,
  type WalletGrant,
} from '../db/schema'
import {
  getDomainKey,
  holdsSigningKey,
  setRotatingKey,
  unverifiedWallets,
  unwrapHeldGrants,
} from '../lib/session'
import { decodeAll } from './codec'
import { Connection, StreamClosedError, type OpenStream } from './connection'
import {
  KEY_TABLES,
  SyncLevel,
  WALLET_TABLES,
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
  /**
   * How many times the tab holding the database has been replaced, which the live queries below are not torn down across. Left out where no tab can take the database over, as the tests do
   */
  leader?: () => number
  open: OpenStream
  /**
   * `GET /api/wallets`, for the wallets a new grant brings into reach
   */
  findWallets: (ids: string[]) => Promise<Row[]>
  /**
   * True if the session may still be used, asked over HTTP after a stream closed without the server saying why
   *
   * The browser learns no status code from a WebSocket refused at the upgrade, so a session the server has ended looks exactly like a network failure. Without asking, the streams of a session whose keys another device replaced would reconnect for ever instead of asking to login
   */
  probeSession: () => Promise<boolean>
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
 * In ms
 */
const SETTLE_TIMEOUT = 30 * 1000

/**
 * Whether `table`'s rows are sealed under a wallet's domain key: `wallets` itself and every table in a wallet
 */
function sealsUnderDomainKey(table: ClientSyncTable): boolean {
  return table.wallet !== null && table.plaintext !== null
}

const LEVELS = [...new Set(syncTableList.map((t) => t.level))].sort(
  (a, b) => a - b,
)
// every wallet stream needs the user's own grant stored on the server, which is uploaded below this level
const FIRST_WALLET_LEVEL = Math.min(
  ...syncTableList.filter((t) => t.scope === 'wallet').map((t) => t.level),
) as SyncLevel

// not made with drizzle as they are used with the live query system
const QUEUED_QUERY =
  'SELECT table_name, count(*)::int AS count FROM sync_outbox GROUP BY table_name'
const PEERS_QUERY = 'SELECT user_id FROM known_users WHERE NOT deleted'
const OFFLINE_QUERY = 'SELECT wallet_id FROM offline_wallets'
/**
 * A wallet someone else shared whose grant is dropped, whose rows are still stored here. the owner's own grant dropped means the wallet was deleted instead, which `deleteWalletsLeftElsewhere` marks on the row
 */
const REVOKED_QUERY = `SELECT g.wallet_id FROM wallet_grants g
  JOIN wallets w ON w.id = g.wallet_id AND NOT w.deleted
  WHERE g.user_id = $1 AND g.granted_by <> $1 AND g.deleted`

/**
 * Keeps the local database and the server in step, with nothing asked of the app beyond ordinary writes to PGlite and saying which tables it needs
 *
 * Downloads: opens every demanded stream, plus always `wallet_grants_held` and `known_users`, and stores what arrives in any order. Each stream resumes from its own cursor
 *
 * Keys: held grants are unwrapped on start, whenever they arrive, and whenever the known user who issued one is added, changed or deleted. A row that can't be opened yet is kept, and opened again whenever the keys change
 *
 * Uploads: every local write lands in the outbox by trigger. The engine opens whichever streams the outbox needs, demanded or not, and sends them level by level within each wallet, waiting for every acknowledgement before the next level
 *
 * Rotations: a wallet another session is rotating is refused as `unavailable`. Its streams reconnect with backoff and its rows stay queued until the rotation ends, whether it completes or is abandoned (docs/security-whitepaper.md, Section 8.3). Nothing sealed under a domain key is uploaded while `wallet_grants_held` and `known_users` aren't live, since a rotation completed while this device was away changes the key rows have to be sealed under, and its grant only opens once its issuer's current entry is stored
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
    liveStreams: 0,
    /**
     * Wallets the server refused because another session is rotating them, until one of their streams goes live or an upload to them is accepted
     */
    locked: [] as string[],
    /**
     * Flags used to wait before assuming the signification of a missing row. While a flag is false, absence means "not here yet"; once it's true, absence means "not there"
     */
    complete: {
      /**
       * True if every grant already in the database is unwrapped, so a wallet with no domain key by now is one we can't read
       */
      domainKeys: false,
      /**
       * True when `wallet_grants_held` and `known_users` completed their initial sync on the streams open at the moment, so a grant whose issuer isn't a known user by now is one we have to verify
       */
      grantIssuers: false,
    },
    /**
     * True when the server said the session ended, such as by logging out or changing the password on another device. Nothing reconnects until the engine starts again
     */
    sessionEnded: false,
    /**
     * True while the engine has something to do itself: a pass running or due, a stream opening or handling a message, or background work in flight
     *
     * False means it has done everything it means to do with what it knows, so nothing more happens until new input arrives. A stream waiting on the server and one waiting out its reconnection backoff are not counted, since neither is work this device owes. `idle` settles on it
     */
    working: false,
    /**
     * True while this device is not in step with the server, so what the app shows may be out of date: the engine is working, a stream hasn't caught up or is waiting to open again, or the device is offline
     *
     * False while no session is syncing, since nothing is then expected from the server at all
     */
    busy: false,
    /**
     * The user the engine is syncing as, or null. Reactive, unlike the private field it mirrors
     */
    syncing: null as string | null,
    /**
     * Whether the browser says it has a network. Streams are all closed while it is false
     */
    online: true,
    /**
     * True while the app is opening a session: claiming the wallets made without an account, and starting the engine. Set through `setStarting`, since the engine isn't running yet and can't see that work itself
     */
    starting: false,
    /**
     * Streams that completed an initial sync at least once since the engine started, as `${table}:${domainId}`. A stream that drops and opens again stays in it, since the rows it delivered are still stored
     */
    caughtUp: [] as string[],
    /**
     * Streams the server refused before they ever went live, as `${table}:${domainId}`. None of them is opened again until the grants change, so what is stored of them is all this device will have
     */
    refused: [] as string[],
    /**
     * Wallets someone else shared whose grant was dropped, whose rows are still stored here. They stay until the user keeps or deletes the wallet, so an untrusted session closing its tab takes them with it
     */
    revoked: [] as string[],
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
  private userId: string | null = null
  // the peers of the last `onKnownUsers`, to tell which ones changed
  private knownPeers = new Set<string>()
  private demands = new Map<string, Demand>()
  private connections = new Map<string, Connection>()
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
   * Wallets whose rows wait for `resync` to rewind their streams' cursors, so nothing uploads what is about to be downloaded again
   */
  private resyncing = new Set<string>()
  /**
   * Streams that may not open while their cursor is being rewound, as `${table}:${domainId}`
   */
  private rewinding = new Set<string>()
  /**
   * True while a session probe is in flight
   */
  private probing = false
  private unsubscribe?: () => Promise<void>
  private rekeying: Promise<void> = Promise.resolve()
  private running?: Promise<void>
  private again = false
  private timer?: ReturnType<typeof setTimeout>
  private timerAt = 0
  /**
   * True if the scheduled pass is only there to retry a reconnection, which nothing waits on
   */
  private timerIsRetry = false
  /**
   * Work started outside a pass and not awaited by its caller, which each end by scheduling a pass
   */
  private background = new Set<Promise<unknown>>()
  private idleWaiters = new Set<() => void>()

  constructor(private deps: SyncEngineDeps) {
    // undefined outside a browser
    this.status.online = globalThis.navigator?.onLine ?? true
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.status.online = true
        this.retries.clear()
        this.schedule()
      })
      window.addEventListener('offline', () => {
        this.status.online = false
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
   * Say whether the app is opening a session, which happens before the engine runs and counts as busy
   */
  setStarting(starting: boolean) {
    this.status.starting = starting
    this.updateBusy()
  }

  /**
   * Sync as `userId`, switching from whoever was syncing before
   */
  async start(userId: string) {
    // the same user logging in again after the server ended their session starts over
    if (this.userId === userId && !this.status.sessionEnded) {
      return
    }
    await this.stop()
    this.userId = userId
    this.status.syncing = userId
    // a session that starts downloads everything again, so no list can claim it is complete yet
    this.status.caughtUp = []
    this.status.sessionEnded = false
    // grants stored before this session are never delivered again
    await this.rekey(() => true, false)
    if (this.userId !== userId) {
      return
    }
    this.status.complete.domainKeys = true
    await this.retryUndecoded()
    // a grant dropped while this device was away is the only sign it has of a wallet deleted elsewhere
    await this.store.deleteWalletsLeftElsewhere(userId)
    // a rotation this device started seals under its new key, whatever the grants unwrap to, once it holds the flag. one prepared under other account keys waits for a session holding them
    for (const rotation of await this.store.rotations()) {
      if (
        rotation.stage !== 'locking' &&
        holdsSigningKey(rotation.signingPublicKey)
      ) {
        setRotatingKey(rotation.walletId, rotation.domainKey)
      }
    }
    // called with the current rows first, then on every change
    const watched = await Promise.all([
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
      this.deps
        .pg()
        .live.query<{ wallet_id: string }>(OFFLINE_QUERY, [], (results) =>
          this.onOffline(results.rows.map((wallet) => wallet.wallet_id)),
        ),
      this.deps
        .pg()
        .live.query<{ wallet_id: string }>(REVOKED_QUERY, [userId], (results) =>
          this.onRevoked(results.rows.map((wallet) => wallet.wallet_id)),
        ),
    ])
    // the connection and the leader these were made against. A closed connection took them down with it, so there is nothing to ask of it and no channel to ask on
    const connection = this.deps.pg()
    const leader = this.deps.leader?.()
    const unsubscribe = async () => {
      if (connection.closed) {
        return
      }
      // a leader that replaced that one never held these, so dropping them fails on the prepared statements PGlite deallocates by name. It is asked anyway: that is what takes their notification listeners off this tab, which otherwise answer every later write by querying views that are not there. Each is asked whatever the others did, so none is left behind
      const stale = this.deps.leader?.() !== leader
      const dropped = await Promise.allSettled(
        watched.map((query) => query.unsubscribe()),
      )
      const failed = dropped.find((result) => result.status === 'rejected')
      if (failed && !stale) {
        throw failed.reason
      }
    }
    if (this.userId !== userId) {
      await unsubscribe()
      return
    }
    this.unsubscribe = unsubscribe
  }

  /**
   * Stop, and keep everything synced to this device
   */
  async stop() {
    this.userId = null
    this.status.syncing = null
    this.knownPeers.clear()
    this.status.complete.domainKeys = false
    this.status.locked = []
    this.status.revoked = []
    this.demands.delete('offline')
    clearTimeout(this.timer)
    this.timer = undefined
    const unsubscribe = this.unsubscribe
    this.unsubscribe = undefined
    const connections = [...this.connections.values()]
    for (const connection of connections) {
      connection.close()
    }
    this.connections.clear()
    this.status.refused = []
    this.retries.clear()
    this.suspects.clear()
    await Promise.all([
      unsubscribe?.(),
      this.running,
      ...this.background,
      ...connections.map((c) => c.closed),
    ])
    this.updateLive()
    this.updateBusy()
  }

  /**
   * Stop, and delete everything synced to this device
   */
  async clear() {
    await this.stop()
    await this.store.clear()
    // clear the caught up tables too to show the loading indicator instead of an empty list
    this.status.caughtUp = []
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
   * @param options `timeout` in ms. Set `everyRowOpened` to true for an operation that has to read every row rather than only hold it: it then also waits until every row of `tables` is opened, so it never settles while one of them stays unopenable
   * @throws If the engine isn't running, or it takes longer than the timeout
   */
  async settle(
    tables: SyncTableName[],
    walletIds: string[] = [],
    { timeout = SETTLE_TIMEOUT, everyRowOpened = false } = {},
  ) {
    const source = `settle:${crypto.randomUUID()}`
    this.setDemand(source, tables, walletIds)
    // whether anything the answer depends on moved since the last check. true to begin with, so the first check happens right away
    let changed = true
    let wake: (() => void) | undefined
    // `unsettled` asks the database questions the status can't answer itself, so every change is a reason to ask again
    const stop = watch(
      this.status,
      () => {
        changed = true
        wake?.()
      },
      { deep: true },
    )
    try {
      const deadline = Date.now() + timeout
      // why it isn't settled yet, which the timeout reports
      let reason: string | undefined = 'nothing was checked yet'
      while (reason) {
        if (Date.now() > deadline) {
          throw new Error(
            `Timed out syncing ${tables.join(', ')}, since ${reason}`,
          )
        }
        if (changed) {
          // cleared before the check, so a change arriving during it is not taken for one the check already saw
          changed = false
          reason = await this.unsettled(tables, walletIds, everyRowOpened)
        } else {
          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, deadline - Date.now())
            wake = () => {
              clearTimeout(timer)
              resolve()
            }
          })
          wake = undefined
        }
      }
    } finally {
      stop()
      this.setDemand(source, [])
    }
  }

  /**
   * Whether `tables` may still deliver rows this device doesn't have. Used to decide to show a loading indicator
   *
   * False as soon as each of them completed one initial sync, and it stays false while a stream drops and opens again, so a loading indicator never replaces live data. A stream the server refused counts as caught up too: it is opened again only once the grants change, so what is stored of it is all this device will have. False as well when nothing is expected: no session is syncing, the device is offline, or the server ended the session
   *
   * A wallet whose streams the engine holds back, because rows of a lower level are still queued or because it is being resynced, stays catching up until they open
   *
   * @param walletIds The wallets to answer for, for wallet tables
   */
  catchingUp(tables: SyncTableName[], walletIds: string[] = []): boolean {
    // the session is being opened, so every stream is still to come
    if (this.status.starting) {
      return true
    }
    const userId = this.status.syncing
    if (!userId || !this.status.online || this.status.sessionEnded) {
      return false
    }
    return tables.some((name) => {
      const domains = syncTables[name].scope === 'user' ? [userId] : walletIds
      return domains.some((domainId) => {
        const key = `${name}:${domainId}`
        return (
          !this.status.caughtUp.includes(key) &&
          !this.status.refused.includes(key)
        )
      })
    })
  }

  /**
   * Why `tables` may still deliver or send rows, or undefined once nothing of them is outstanding
   *
   * @param everyRowOpened Set to true when every row has to be opened, not only stored
   */
  private async unsettled(
    tables: SyncTableName[],
    walletIds: string[],
    everyRowOpened: boolean,
  ): Promise<string | undefined> {
    const userId = this.userId
    if (!userId) {
      throw new Error('Not syncing')
    }
    for (const name of tables) {
      const table = syncTables[name]
      for (const domainId of table.scope === 'user' ? [userId] : walletIds) {
        const key = `${name}:${domainId}`
        if (this.connections.get(key)?.status !== 'live') {
          return `${key} has not caught up`
        }
        if ((await this.store.queuedRows(table, domainId, 1)).length > 0) {
          return `${key} has rows left to upload`
        }
        if (everyRowOpened && (await this.store.hasUnopened(table, domainId))) {
          return `${key} holds a row this device cannot open`
        }
      }
    }
  }

  /**
   * Run `work` with the streams `keys` names closed and none of them allowed to open, so nothing it changes is read or written meanwhile
   *
   * @param wallets The wallets those streams belong to, which upload nothing meanwhile
   */
  private async whileClosed(
    keys: string[],
    wallets: string[],
    work: () => Promise<void>,
  ) {
    for (const key of keys) {
      this.rewinding.add(key)
    }
    for (const walletId of wallets) {
      this.resyncing.add(walletId)
    }
    try {
      const closing = keys.flatMap((key) => {
        const connection = this.connections.get(key)
        if (!connection) {
          return []
        }
        connection.close()
        this.connections.delete(key)
        return [connection]
      })
      // a message still being stored would move the cursor forward again
      await Promise.all(closing.map((c) => c.closed))
      await work()
    } finally {
      for (const key of keys) {
        this.rewinding.delete(key)
      }
      for (const walletId of wallets) {
        this.resyncing.delete(walletId)
      }
      this.updateLive()
      this.schedule()
    }
  }

  /**
   * Download every row of `walletId` again, deleted ones included, which a first sync leaves out. Streams of the wallet already open are reopened
   */
  async resync(walletId: string) {
    const keys = WALLET_TABLES.map((name) => `${name}:${walletId}`)
    await this.whileClosed(keys, [walletId], () =>
      this.store.rewindCursors(keys),
    )
  }

  /**
   * Download the known-users list again, deleted entries included, which a first sync leaves out. A device missing a deleted entry can't change the password, since the server refuses a change that leaves one out, and reads an older live entry for a peer as current (docs/security-whitepaper.md, Section 7.4)
   *
   * Uploads sealed under a domain key wait while the stream is closed, since the known users are what vouch for the issuer of a grant
   *
   * @throws If the engine isn't running
   */
  async resyncKnownUsers() {
    const userId = this.userId
    if (!userId) {
      throw new Error('Not syncing')
    }
    const keys = [`${syncTables.known_users.name}:${userId}`]
    await this.whileClosed(keys, [], () => this.store.rewindCursors(keys))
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

  /**
   * @param retry Whether the pass is only due to retry a reconnection
   */
  private schedule(delay = DEBOUNCE, retry = false) {
    const at = Date.now() + delay
    if (!retry) {
      // a pass is due for a reason someone can wait on, whichever timer ends up firing it
      this.timerIsRetry = false
    }
    if (this.timer && this.timerAt <= at) {
      this.updateBusy()
      return
    }
    clearTimeout(this.timer)
    this.timerAt = at
    this.timerIsRetry = retry
    this.timer = setTimeout(() => {
      this.timer = undefined
      void this.reconcile()
    }, delay)
    this.updateBusy()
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
        // the pass is tried again on a backoff, like a reconnection, so nothing waits on it either
        this.schedule(MAX_RETRY_DELAY, true)
      } finally {
        this.running = undefined
        this.updateBusy()
      }
    })()
    this.updateBusy()
    return this.running
  }

  /**
   * Recompute `status.working` and `status.busy`, and let whoever awaits `idle` through once the engine has nothing left to do itself
   */
  private updateBusy() {
    const working =
      this.running !== undefined ||
      (this.timer !== undefined && !this.timerIsRetry) ||
      this.background.size > 0 ||
      // a stream still opening or applying a message is about to change what a pass would do, and a closed one still in the map has its `onClosed` to run. one waiting for what the server answers is not counted
      [...this.connections.values()].some(
        (c) => c.opening || c.applying || c.status === 'closed',
      )
    this.status.working = working
    // a stream the server has yet to answer, and one waiting out its backoff, both leave the app showing less than the server has, which `working` deliberately ignores
    this.status.busy =
      this.status.starting ||
      (this.status.syncing !== null &&
        !this.status.sessionEnded &&
        (working ||
          !this.status.online ||
          this.retries.size > 0 ||
          [...this.connections.values()].some((c) => c.status !== 'live')))
    if (working) {
      return
    }
    const waiters = [...this.idleWaiters]
    this.idleWaiters.clear()
    for (const waiter of waiters) {
      waiter()
    }
  }

  /**
   * Settles once `status.working` is false, so whatever the engine means to do with what it knows is done
   */
  idle(): Promise<void> {
    if (!this.status.working) {
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => this.idleWaiters.add(resolve))
  }

  /**
   * Count `work` as busy until it settles. For work started outside a pass that nothing awaits
   */
  private track<T>(work: Promise<T>): Promise<T> {
    this.background.add(work)
    this.updateBusy()
    void work
      .catch(() => {})
      .finally(() => {
        this.background.delete(work)
        this.updateBusy()
      })
    return work
  }

  /**
   * Open the streams that are wanted, close the others, and upload what is queued, level by level
   */
  private async pass() {
    const userId = this.userId
    const wanted =
      userId && this.status.online ? await this.wanted(userId) : new Map()

    for (const [key, connection] of this.connections) {
      if (!wanted.has(key)) {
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
        // the row of a wallet whose issuer has to be verified waits for that, not for a claim, so its streams still open to download
        const heldBack = unverifiedWallets()
        unclaimed = new Set(
          [...unsettled].filter((id) => !heldBack.includes(id)),
        )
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
      this.status.sessionEnded ||
      this.connections.has(key) ||
      this.status.refused.includes(key) ||
      (this.retries.get(key)?.at ?? 0) > Date.now() ||
      this.rewinding.has(key)
    ) {
      return
    }
    const connection = new Connection(key, target.table, target.domainId, {
      open: this.deps.open,
      store: this.store,
      onApplied: (c, rows) => this.onApplied(c.table, rows),
      onLive: (c) => this.onLive(c),
      onRotationsCleared: (walletIds) => {
        for (const walletId of walletIds) {
          this.retryWallet(walletId)
        }
      },
      onChange: () => this.updateBusy(),
    })
    const openedAt = Date.now()
    this.connections.set(key, connection)
    void connection.closed.then(() => this.onClosed(connection, openedAt))
  }

  /**
   * Wallets whose rows `connection` uploads or refused: its own for a wallet stream, or those `rows` belong to for a user-scoped one
   */
  private walletsOf(connection: Connection, rows: Row[]): string[] {
    const { table, domainId } = connection
    if (table.scope === 'wallet') {
      return [domainId]
    }
    return table.walletKey
      ? [...new Set(rows.map((row) => row[table.walletKey!] as string))]
      : []
  }

  private markLocked(walletIds: string[]) {
    const added = walletIds.filter((id) => !this.status.locked.includes(id))
    if (added.length > 0) {
      this.status.locked = [...this.status.locked, ...added]
    }
  }

  private unmarkLocked(walletIds: string[]) {
    if (walletIds.some((id) => this.status.locked.includes(id))) {
      this.status.locked = this.status.locked.filter(
        (id) => !walletIds.includes(id),
      )
    }
  }

  /**
   * Reconnect the streams of `walletId` now rather than after their backoff, such as once this session holds its rotation flag
   */
  retryWallet(walletId: string) {
    this.unmarkLocked([walletId])
    for (const key of this.retries.keys()) {
      if (key.endsWith(`:${walletId}`)) {
        this.retries.delete(key)
      }
    }
    this.schedule()
  }

  /**
   * Ask whether the session may still be used, and stop reconnecting for good if it may not
   *
   * One question at a time, and none while nothing is syncing or the browser says it has no network, so a wave of streams failing together asks once and a device that knows it is offline asks nothing
   */
  private async probeSession() {
    if (
      this.probing ||
      !this.userId ||
      this.status.sessionEnded ||
      !this.status.online
    ) {
      return
    }
    this.probing = true
    try {
      const valid = await this.deps.probeSession()
      if (!valid && this.userId) {
        this.status.sessionEnded = true
      }
    } finally {
      this.probing = false
    }
  }

  /**
   * Unwrap the domain key of every wallet a grant `userId` holds that `which` selects, against the known users and the key sources stored, and store the key sources that changed
   *
   * @returns The wallets whose grants were looked at, whether their key changed or not
   */
  private async unwrap(
    userId: string,
    which: (grant: WalletGrant) => boolean,
  ): Promise<string[]> {
    const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
    const held = grants.filter((grant) => grant.userId === userId)
    // every grant of a wallet, since whether one is accepted depends on the others
    const wallets = new Set(held.filter(which).map((grant) => grant.walletId))
    if (wallets.size === 0) {
      return []
    }
    const changed = await unwrapHeldGrants(
      held.filter((grant) => wallets.has(grant.walletId)),
      knownUsers,
      await this.store.keySources(),
    )
    await this.store.saveKeySources(changed)
    return [...wallets]
  }

  private onClosed(connection: Connection, openedAt: number) {
    try {
      this.handleClosed(connection, openedAt)
    } finally {
      // the connection counts as busy until the whole of `handleClosed` ran, since not every path through it schedules a pass
      this.updateBusy()
    }
  }

  private handleClosed(connection: Connection, openedAt: number) {
    const { key } = connection
    if (this.connections.get(key) === connection) {
      this.connections.delete(key)
    }
    this.updateLive()
    if (connection.stopped) {
      return
    }
    const code = connection.error?.code
    if (code === 'unauthenticated') {
      this.status.sessionEnded = true
      return
    }
    if (code === undefined && !connection.wasLive) {
      // the stream closed without the server saying why, which is all the browser reports of a handshake refused at the WebSocket upgrade. asking over HTTP is the only way to tell a session the server ended from a network that dropped. a message this device failed to store closes a stream the same way, and costs one question that answers that the session is fine
      void this.track(this.probeSession())
    }
    if (connection.table.scope === 'wallet') {
      if (code === 'unavailable') {
        this.markLocked([connection.domainId])
      } else if (code === 'permission_denied' || code === 'not_found') {
        // the wallet waits for no rotation: access to it is gone, or the wallet is. a stream refused this way never goes live, so nothing else would clear the mark a rotation that started before the revocation left
        this.unmarkLocked([connection.domainId])
        if (code === 'not_found') {
          void this.track(this.walletGone(connection.domainId))
        }
      }
    }
    if (
      !connection.wasLive &&
      (code === 'permission_denied' || code === 'not_found')
    ) {
      // retried once grants change, see onApplied
      this.status.refused = [...this.status.refused, key]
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
      await this.rekey((grant) => grant.walletId === walletId, false)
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
    const sealed = sealsUnderDomainKey(table)
    // a wallet whose issuer has to be verified either has no key, or has the old key of a grant its owner reissued under new keys
    // a wallet being resynced uploads nothing while its streams are closed, so nothing it is about to download again races with an upload
    const heldBack = [
      ...unsettled,
      ...this.resyncing,
      ...(sealed ? unverifiedWallets() : []),
    ]
    const blocked =
      (table.scope === 'wallet' && heldBack.includes(domainId)) ||
      (sealed && !this.grantIssuersComplete())
    if (connection && connection.status !== 'closed' && !blocked) {
      try {
        await this.upload(connection, heldBack)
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
        if (code === 'unavailable') {
          // refused only until the rotation ends, so the batch stays queued as it is and the stream reconnects with backoff
          this.markLocked(this.walletsOf(connection, rows))
          return
        }
        if (code === 'out_of_range') {
          // dated further ahead than the server's clock allows, so it is sent again once the server's clock caught up with it
          console.warn(
            `The server refused ${table.name} rows dated ahead of its clock, sending them again later`,
          )
          return
        }
        if (code !== 'permission_denied' && code !== 'invalid_argument') {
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
      this.unmarkLocked(this.walletsOf(connection, rows))
      await this.store.unqueue(table, rows)
    }
  }

  private async onApplied(table: ClientSyncTable, rows: Row[]) {
    // a known-users row goes through the live query in `start` instead, which sees it however it was written
    if (rows.length === 0 || table.table !== walletGrants) {
      return
    }
    const ids = new Set(rows.map((row) => row.id))
    // logged by `rekey`, and tried again on the next start
    await this.rekey((grant) => ids.has(grant.id)).catch(() => {})
    if (this.userId && rows.some((row) => row.deleted)) {
      await this.store.deleteWalletsLeftElsewhere(this.userId)
    }
  }

  /**
   * Unwrap the grants these peers issued again, whether their entry arrived from a stream or the app just verified them
   */
  private onKnownUsers(userIds: string[]) {
    const peers = new Set(userIds)
    // a peer who just left the list is selected too, so the keys their grants gave are forgotten. selecting only the current peers would leave a wallet readable after the user deleted the entry vouching for the grant it came from
    const changed = new Set([...peers, ...this.knownPeers])
    this.knownPeers = peers
    // logged by `rekey`
    void this.track(this.rekey((grant) => changed.has(grant.grantedBy))).catch(
      () => {},
    )
  }

  /**
   * Unwrap the grants `which` selects again, and open what their keys reach
   *
   * Waits for previous invocations to complete, since each reads the key sources the previous one may be storing
   *
   * @param reach Whether to open what the new keys reach, left out while starting, which does it itself
   */
  private rekey(
    which: (grant: WalletGrant) => boolean,
    reach = true,
  ): Promise<void> {
    const run = this.rekeying.then(() => this.rekeyGrants(which, reach))
    // the next run waits for this one whether it failed or not. the caller is told it failed
    this.rekeying = run.catch((err) =>
      console.error('Failed to unwrap grants again', err),
    )
    return run
  }

  /**
   * @param reach Whether to open what the new keys reach, left out while starting, which does it itself
   */
  private async rekeyGrants(
    which: (grant: WalletGrant) => boolean,
    reach: boolean,
  ) {
    if (!this.userId) {
      return
    }
    // unwrap anyways and return which wallets' keys changed
    const touched = await this.unwrap(this.userId, which)

    // nothing left to do if nothing was touched or we got asked not to open what was rekeyed
    if (touched.length === 0 || !reach) {
      return
    }
    // a new key may open a stream that was refused, a row kept unopened, or a wallet we don't store yet
    this.status.refused = []
    await this.retryUndecoded()
    void this.track(this.fetchWallets(touched))
    this.schedule()
  }

  /**
   * Whether every table deciding which domain keys are held completed its initial sync on the stream open now: the grants, and the known users vouching for whoever issued them
   */
  private grantIssuersComplete(): boolean {
    return KEY_TABLES.every(
      (name) =>
        this.connections.get(`${name}:${this.userId}`)?.status === 'live',
    )
  }

  private onLive(connection: Connection) {
    this.retries.delete(connection.key)
    if (!this.status.caughtUp.includes(connection.key)) {
      this.status.caughtUp = [...this.status.caughtUp, connection.key]
    }
    this.updateLive()
    if (connection.table.scope === 'wallet') {
      this.unmarkLocked([connection.domainId])
    }
    if ((KEY_TABLES as ReadonlyArray<string>).includes(connection.table.name)) {
      void this.track(this.fetchWallets())
      // uploads sealed under a domain key waited for the grants to catch up
      this.schedule()
    }
  }

  /**
   * Fetch the server's current rows for wallets we hold a key for, which the `wallets` stream can't deliver on its own
   *
   * A stream only pushes a row when its own table changes, so it delivers nothing for a wallet a new grant brings into reach, and it silently drops the rows of a wallet our grant was deleted on, which its `visible` condition hid from us at the time. A grant coming back therefore leaves a wallet we store holding whatever it held when access was lost, the server-owned `rotating` column included, with nothing later to correct it
   *
   * @param ids The wallets to fetch. Left out, every wallet we hold a grant on and don't store, which is all a stream going live can know is behind
   */
  private async fetchWallets(ids?: string[]) {
    const userId = this.userId
    if (!userId) {
      return
    }
    try {
      // a wallet whose key we don't hold can't be opened, and the interface offers nothing on it until it can, so its row and its flag can wait for the pass that unwraps it
      const wanted = (ids ?? (await this.store.missingWallets(userId))).filter(
        (id) => getDomainKey(id),
      )
      if (wanted.length === 0) {
        return
      }
      const wire = await this.deps.findWallets(wanted)
      // the same server-owned column the stream carries, which this fetch is the only other source of
      for (const walletId of await this.store.saveRotationFlags(wire)) {
        this.retryWallet(walletId)
      }
      const { rows, undecoded } = await decodeAll(
        syncTables.wallets,
        wire,
        userId,
      )
      await this.store.applyRemote(
        syncTables.wallets,
        rows,
        undefined,
        undecoded,
      )
    } catch (err) {
      console.error('Failed to fetch wallets the streams cannot deliver', err)
    }
  }

  /**
   * Open the rows kept because they couldn't be opened, and store those that open now
   */
  private async retryUndecoded() {
    const groups = new Map<string, SyncUndecoded[]>()
    for (const entry of await this.store.undecoded()) {
      const key = `${entry.table}:${entry.domain}`
      groups.set(key, [...(groups.get(key) ?? []), entry])
    }
    for (const entries of groups.values()) {
      const { table: name, domain } = entries[0]!
      const table = syncTables[name as SyncTableName]
      if (!table) {
        continue
      }
      const { rows } = await decodeAll(
        table,
        entries.map((entry) => entry.wire),
        domain,
      )
      if (rows.length > 0) {
        await this.store.applyRemote(
          table,
          rows,
          undefined,
          undefined,
          table.scope === 'wallet' ? domain : undefined,
        )
        await this.onApplied(table, rows)
      }
    }
  }

  /**
   * Hold every stream of the wallets the user keeps available offline, whichever page is shown, so what is stored of them here is whole whenever access to them goes away
   *
   * The wallet's own row travels on the user-scoped `wallets` stream, so that one is demanded for the user rather than per wallet
   */
  private onOffline(walletIds: string[]) {
    this.setDemand(
      'offline',
      walletIds.length > 0 ? ['wallets', ...WALLET_TABLES] : [],
      walletIds,
    )
  }

  private onRevoked(walletIds: string[]) {
    this.status.revoked = walletIds
  }

  private onQueued(rows: { table_name: string; count: number }[]) {
    this.queued = new Map(rows.map((r) => [r.table_name, r.count]))
    this.status.pending = rows.reduce((sum, r) => sum + r.count, 0)
    this.schedule()
  }

  private updateLive() {
    this.status.liveStreams = [...this.connections.values()].filter(
      (c) => c.status === 'live',
    ).length
    this.status.complete.grantIssuers = this.grantIssuersComplete()
  }

  // retries reconnect on a timer, since nothing else would trigger a pass
  private wakeForNextChange() {
    const now = Date.now()
    const wakes = [...this.retries.values()]
      .map((r) => r.at)
      .filter((at) => at > now)
    if (wakes.length > 0) {
      this.schedule(Math.min(...wakes) - now + 1, true)
    }
  }
}
