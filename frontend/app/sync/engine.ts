import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { computed, reactive, toRaw, watch } from 'vue'
import {
  walletGrants,
  type SyncUndecoded,
  type WalletGrant,
} from '../db/schema'
import {
  forgetDomainKey,
  getDomainKey,
  holdsSigningKey,
  setRotatingKey,
  unverifiedWallets,
  unwrapHeldGrants,
} from '../lib/session'
import type { sync } from '../lib/client'
import { FINAL_REFUSALS } from '../lib/shared'
import { decodeAll } from './codec'
import { Connection, cursorKey, type OpenStream } from './connection'
import {
  WALLET_TABLES,
  syncTables,
  tablesOf,
  type ClientSyncTable,
  type DomainType,
  type Row,
  type SyncTableName,
} from './registry'
import { createLocalStore, type LocalDb, type LocalStore } from './store'

export interface SyncEngineDeps {
  /**
   * Read on each use, because reconnecting to the database worker replaces the database
   */
  db: () => LocalDb
  pg: () => PGliteWithLive
  /**
   * Get how many times the tab holding the database changed. Left out in tests, where no other tab exists
   */
  leader?: () => number
  open: OpenStream
  /**
   * `GET /api/wallets`, to fetch wallets a new grant gives access to
   */
  findWallets: (ids: string[]) => Promise<Row[]>
  /**
   * Returns true if the session is still valid. Asked over HTTP after a stream closed without an error
   *
   * A WebSocket refused at the upgrade gives no status code, so an ended session looks like a network failure
   */
  probeSession: () => Promise<boolean>
  /**
   * First delay in ms before reconnecting a stream or running a failed pass again, doubled on every failure
   */
  retryDelay?: number
}

/**
 * Delay in ms before a scheduled pass
 */
const DEBOUNCE = 100
/**
 * First reconnection delay in ms
 */
const DEFAULT_RETRY_DELAY = 1000
/**
 * Maximum reconnection delay in ms
 */
const MAX_RETRY_DELAY = 30 * 1000
/**
 * Delay in ms after which we try a wallet another session rotates again, even if its flag says the rotation still runs. Covers a flag we failed to read
 */
const LOCK_HOLD_DURATION = 5 * 60 * 1000
/**
 * Duration in ms after which a stream reconnects without delay when it drops
 */
const STABLE_AFTER = 30 * 1000
/**
 * Rows per uploaded batch
 */
// bounds the size of one WebSocket message. The server splits a batch into statements small enough for one NOTIFY each
const UPLOAD_BATCH_SIZE = 200
/**
 * Default timeout in ms of `settle`
 */
const SETTLE_TIMEOUT = 30 * 1000

/**
 * Get the delay in ms before retrying after `attempts` failures in a row
 *
 * @param base First delay in ms, doubled on every failure
 */
function backoff(attempts: number, base: number): number {
  if (attempts === 0) {
    return 0
  }
  return (
    Math.min(MAX_RETRY_DELAY, base * 2 ** (attempts - 1)) *
    (0.5 + Math.random() / 2)
  )
}

// plain SQL, because the live query system needs it
const QUEUED_QUERY =
  'SELECT table_name, count(*)::int AS count FROM sync_outbox GROUP BY table_name'
const PEERS_QUERY = 'SELECT user_id FROM known_users WHERE NOT deleted'
const OFFLINE_QUERY = 'SELECT wallet_id FROM offline_wallets'
const ROTATIONS_QUERY = 'SELECT wallet_id, lease_id FROM wallet_rotations'
/**
 * Wallets shared with the user whose grant is dropped, with rows still stored here
 *
 * The owner's own dropped grant means a deleted wallet instead, handled by `deleteWalletsLeftElsewhere`
 */
const REVOKED_QUERY = `SELECT g.wallet_id FROM wallet_grants g
  JOIN wallets w ON w.id = g.wallet_id AND NOT w.deleted
  WHERE g.user_id = $1 AND g.granted_by <> $1 AND g.deleted`

/**
 * Syncs the local database with the server. The app only writes to PGlite and says which wallets it shows
 *
 * Downloads: one stream per domain carries every table of it. The user's stream is always open, and we open the stream of every demanded wallet. Each table resumes from its own cursor
 *
 * Keys: we unwrap held grants on start, when they arrive, and when their issuer's known-user entry changes. Rows that can't be opened are stored and retried when the keys change
 *
 * Uploads: triggers fill the outbox. We open the streams it needs, and each stream uploads in its own loop, one batch at a time, across its tables in registry order, so a parent is stored before its children. Wallets upload in parallel. A wallet's stream opens only once its claim is uploaded, because the server checks access when a stream opens. The server never pushes our own writes back, so an acknowledgement moves the cursors and is handled like the rows arriving
 *
 * Rotations: a wallet another session rotates is refused as `unavailable`, with the lease of the lock (docs/security-whitepaper.md, Section 8.3). We hold the wallet while its stored flag carries that lease: its stream stays closed and its rows stay queued. We upload nothing sealed under a domain key until the user's stream is live, because a rotation may have changed the key
 */
export class SyncEngine {
  readonly status = reactive({
    /**
     * Local rows waiting to be uploaded
     */
    pending: 0,
    /**
     * Streams that have completed the initial sync of every table
     */
    liveStreams: 0,
    /**
     * Lease of the rotation lock of each wallet the server reports as rotating, by wallet id. From `wallet_rotations`
     */
    rotations: {} as Record<string, string>,
    /**
     * Flags telling what a missing row means. While false, it may not be here yet. Once true, it doesn't exist
     */
    complete: {
      /**
       * True once every stored grant is unwrapped. A wallet still without a domain key is unreadable
       */
      domainKeys: false,
      /**
       * True once the user's stream is live. A grant whose issuer still isn't a known user needs verification
       */
      grantIssuers: false,
    },
    /**
     * True if the server ended the session, such as after a logout or a password change on another device. Nothing reconnects until the engine starts again
     */
    sessionEnded: false,
    /**
     * True while the engine has work: a pass running or due, a stream opening or handling a message, or background work
     *
     * Waiting for the server or for a reconnection backoff doesn't count. `idle` resolves when it is false
     */
    working: false,
    /**
     * True while the engine works or waits for the server to answer: the app opens a session, the engine is working, or a stream waits for its initial sync
     *
     * False while no session is syncing, after the server ended the session, and while the device is offline
     */
    busy: false,
    /**
     * True while the engine can't reach the server: the device has no network, or a stream waits out its reconnection backoff
     *
     * False while no session is syncing and after the server ended the session. Can be true together with `busy`
     */
    offline: false,
    /**
     * User the engine syncs as. Null if not syncing
     */
    syncing: null as string | null,
    /**
     * Whether the browser reports a network. All streams are closed while false
     */
    online: true,
    /**
     * True while the app opens a session, before the engine runs. Set with `setStarting`
     */
    starting: false,
    /**
     * Tables that completed an initial sync in a domain since the engine started, as `${table}:${domainId}`. A table stays in it when its stream reconnects
     */
    caughtUp: [] as string[],
    /**
     * Domains whose stream the server refused before it went live. They reopen only when the grants change
     */
    refused: [] as string[],
    /**
     * Wallets shared with the user whose grant was dropped, with rows still stored here. They stay until the user keeps or deletes the wallet
     */
    revoked: [] as string[],
    /**
     * Domains whose stream runs an upload loop
     */
    uploading: [] as string[],
    /**
     * Rows the server refused for good. We deleted them, and the server sent its version back if it had one. The app reports them, then empties the list
     */
    dropped: [] as { table: string; id: string }[],
    /**
     * True while the server refuses rows dated by this device's clock as too far ahead of its own. Those streams upload nothing until the clock is set right
     */
    clockAhead: computed(() =>
      [...this.uploadHolds.values()].some((hold) => hold.clockAhead),
    ),
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
  private userId: string | null = null
  // the peers of the last `onKnownUsers`, to tell which ones changed
  private knownPeers = new Set<string>()
  /**
   * Wallets each source shows, such as the router
   */
  private demands = new Map<string, string[]>()
  /**
   * Stream of each domain, by domain id
   */
  private connections = new Map<string, Connection>()
  /**
   * When each domain's stream may reconnect
   *
   * After a failure, the backoff grows with `attempts`. Going live keeps it, so a stream the server ends after every reconnection still backs off. It resets once a stream stays open for `STABLE_AFTER`
   */
  private retries = new Map<string, { attempts: number; at: number }>()
  /**
   * When each domain's stream may upload again, after the server refused rows of its last batch that it may accept later. The backoff grows while those rows stay refused, and resets once a batch has none
   *
   * `clockAhead` is true if the server refused a row dated by the current clock as ahead of its own
   *
   * `retryWallet` and a change of a wallet's grants end the wait sooner
   */
  private uploadHolds = reactive(
    new Map<string, { attempts: number; at: number; clockAhead: boolean }>(),
  )
  /**
   * Wallets the server refused because another session rotates them, by wallet id. While a hold counts, the wallet's stream stays closed and its rows stay out of uploads
   *
   * `leaseId` is the lease of the lock the server refused us for. Once `status.rotations` has shown that lease, `seen` is true and the hold counts only while it still does. The hold counts at most until `until`
   *
   * Kept across passes, because a queued `wallets` row doesn't make the wallet's stream wanted. `retryWallet` and the network coming back end it
   */
  private lockHolds = reactive(
    new Map<string, { leaseId: string; seen: boolean; until: number }>(),
  )
  /**
   * Outbox entries per SQL table name
   */
  private queued = new Map<string, number>()
  /**
   * Tables whose deleted rows each domain's stream asks the server for on its next initial sync
   */
  private withDeleted = new Map<string, SyncTableName[]>()
  /**
   * Domains whose upload loop was asked to run again while running. The loop checks the outbox once more before it ends
   */
  private uploadRequests = new Set<string>()
  /**
   * True while a session probe is in flight
   */
  private probing = false
  private unsubscribe?: () => Promise<void>
  private rekeying: Promise<void> = Promise.resolve()
  private running?: Promise<void>
  private again = false
  /**
   * How many passes failed in a row. Used to compute the delay before the next pass
   */
  private passFailures = 0
  private timer?: ReturnType<typeof setTimeout>
  private timerAt = 0
  /**
   * True if the scheduled pass only retries a reconnection. It doesn't count as work
   */
  private timerIsRetry = false
  /**
   * Work started outside a pass and not awaited by its caller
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
        this.lockHolds.clear()
        this.schedule()
      })
      window.addEventListener('offline', () => {
        this.status.online = false
        this.schedule()
      })
    }
  }

  /**
   * Created on each use, because reconnecting to the database worker replaces the database
   */
  private get store(): LocalStore {
    const db = this.deps.db()
    if (this.cachedStore?.db !== db) {
      this.cachedStore = { db, store: createLocalStore(db) }
    }
    return this.cachedStore.store
  }

  /**
   * Set whether the app is opening a session. Counts as busy
   */
  setStarting(starting: boolean) {
    this.status.starting = starting
    this.updateBusy()
  }

  /**
   * Sync as `userId`, replacing the previous user
   */
  async start(userId: string) {
    // the same user logging in after their session ended starts over
    if (this.userId === userId && !this.status.sessionEnded) {
      return
    }
    await this.stop()
    this.userId = userId
    this.passFailures = 0
    this.status.syncing = userId
    // a new session downloads everything again
    this.status.caughtUp = []
    this.status.sessionEnded = false
    // grants stored before this session are never delivered again
    await this.rekey(() => true, false)
    if (this.userId !== userId) {
      return
    }
    this.status.complete.domainKeys = true
    await this.retryUndecoded()
    // a dropped grant is the only sign of a wallet deleted while this device was away
    await this.store.deleteWalletsLeftElsewhere(userId)
    // a rotation this device started seals under its new key. one prepared under other account keys waits for a session holding them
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
      // unwraps right away when the app adds a known user, without waiting for the server's echo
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
      this.deps.pg().live.query<{
        wallet_id: string
        lease_id: string
      }>(ROTATIONS_QUERY, [], (results) => this.onRotations(results.rows)),
    ])
    // the live queries die with their connection, so there is nothing to unsubscribe once it is closed
    const connection = this.deps.pg()
    const leader = this.deps.leader?.()
    const unsubscribe = async () => {
      if (connection.closed) {
        return
      }
      // a new leader never held these queries, so unsubscribing fails there. we still unsubscribe, to remove their notification listeners from this tab
      // each one is unsubscribed even if another failed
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
   * Stop, and keep the synced data on this device
   */
  async stop() {
    this.userId = null
    this.status.syncing = null
    this.knownPeers.clear()
    this.status.complete.domainKeys = false
    this.status.rotations = {}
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
    this.status.dropped = []
    this.retries.clear()
    this.uploadHolds.clear()
    this.lockHolds.clear()
    this.withDeleted.clear()
    this.uploadRequests.clear()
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
   * Stop, and delete the synced data from this device
   */
  async clear() {
    await this.stop()
    await this.store.clear()
    // show the loading indicator instead of an empty list
    this.status.caughtUp = []
  }

  /**
   * Store rows the server already holds, like a stream would
   */
  async applyRemote(name: SyncTableName, rows: Row[]) {
    const table = syncTables[name]
    await this.store.applyRemote(table, rows)
    await this.onApplied(table, rows)
  }

  /**
   * Wait until `tables` completed their initial sync and uploaded their queued rows, for work that needs a complete local copy
   *
   * @param walletIds Wallets whose tables to sync
   * @param options `timeout` in ms. `everyRowOpened` also waits until every row could be opened. `signal` stops waiting
   * @throws Error if the engine isn't running, or on timeout
   * @throws The reason of `signal` once it aborts
   */
  async settle(
    tables: SyncTableName[],
    walletIds: string[] = [],
    {
      timeout = SETTLE_TIMEOUT,
      everyRowOpened = false,
      signal,
    }: {
      timeout?: number
      everyRowOpened?: boolean
      signal?: AbortSignal
    } = {},
  ) {
    const source = `settle:${crypto.randomUUID()}`
    this.setDemand(source, walletIds)
    // true if something changed since the last check. starts true to check right away
    let changed = true
    let wake: (() => void) | undefined
    // `unsettled` queries the database, so we check again on every status change
    const stop = watch(
      this.status,
      () => {
        changed = true
        wake?.()
      },
      { deep: true },
    )
    const onAbort = () => wake?.()
    signal?.addEventListener('abort', onAbort)
    try {
      const deadline = Date.now() + timeout
      // reported on timeout
      let reason: string | undefined = 'nothing was checked yet'
      while (reason) {
        signal?.throwIfAborted()
        if (Date.now() > deadline) {
          throw new Error(
            `Timed out syncing ${tables.join(', ')}, since ${reason}`,
          )
        }
        if (changed) {
          // cleared before the check, so a change during the check triggers another one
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
      signal?.removeEventListener('abort', onAbort)
      this.setDemand(source, [])
    }
  }

  /**
   * Returns true if `tables` may still deliver missing rows, to show a loading indicator
   *
   * Stays false after one initial sync of a table, even if its stream reconnects. The tables of a refused stream and of a held wallet count as caught up. Also false while offline or not syncing
   *
   * @param walletIds Wallets to check for wallet tables
   */
  catchingUp(tables: SyncTableName[], walletIds: string[] = []): boolean {
    // every stream is still to come
    if (this.status.starting) {
      return true
    }
    const userId = this.status.syncing
    if (!userId || !this.status.online || this.status.sessionEnded) {
      return false
    }
    return tables.some((name) => {
      const table = syncTables[name]
      const domains = table.domainType === 'user' ? [userId] : walletIds
      return domains.some(
        (domainId) =>
          !this.status.caughtUp.includes(cursorKey(table, domainId)) &&
          !this.status.refused.includes(domainId) &&
          !this.held(domainId),
      )
    })
  }

  /**
   * Get why `tables` aren't settled yet. Undefined once they are
   *
   * @param everyRowOpened Also wait until every row could be opened
   * @throws Error when a stream can't upload until the device's clock is set right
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
      for (const domainId of table.domainType === 'user'
        ? [userId]
        : walletIds) {
        const key = cursorKey(table, domainId)
        if (this.uploadHolds.get(domainId)?.clockAhead) {
          throw new Error(
            `${key} can't upload, because this device's clock is ahead of the server's`,
          )
        }
        if (!this.connections.get(domainId)?.live.has(name)) {
          return `${key} has not caught up`
        }
        // answers without a query while a large upload runs
        if (this.status.uploading.includes(domainId)) {
          return `${key} has rows left to upload`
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
   * Close the stream of `domainId`, and reopen it asking for the deleted rows of `tables`
   *
   * Each table downloads again from its cursor, and those of `tables` also every deleted row a first sync leaves out
   */
  private async downloadAgain(domainId: string, tables: SyncTableName[]) {
    this.withDeleted.set(domainId, [
      ...new Set([...(this.withDeleted.get(domainId) ?? []), ...tables]),
    ])
    const connection = this.connections.get(domainId)
    if (connection) {
      connection.close()
      this.connections.delete(domainId)
      await connection.closed
    }
    this.updateLive()
    this.schedule()
  }

  /**
   * Download `walletId` again, including deleted rows a first sync leaves out
   */
  async resync(walletId: string) {
    await this.downloadAgain(walletId, WALLET_TABLES)
  }

  /**
   * Download the known users again, including deleted ones a first sync leaves out. A password change needs them all (docs/security-whitepaper.md, Section 7.4)
   *
   * @throws Error if the engine isn't running
   */
  async resyncKnownUsers() {
    const userId = this.userId
    if (!userId) {
      throw new Error('Not syncing')
    }
    await this.downloadAgain(userId, ['known_users'])
  }

  /**
   * Set the wallets `source` needs. The next pass opens and closes streams to match
   *
   * @param source Who needs the wallets, such as the router
   * @param walletIds Empty to clear the demand
   */
  setDemand(source: string, walletIds: string[]) {
    if (walletIds.length === 0) {
      this.demands.delete(source)
    } else {
      this.demands.set(source, walletIds)
    }
    this.schedule()
  }

  /**
   * Schedule a pass in `delay` ms, unless one is due sooner
   *
   * @param retry True if the pass only retries a reconnection
   */
  private schedule(delay = DEBOUNCE, retry = false) {
    const at = Date.now() + delay
    if (!retry) {
      // the pass is real work, whichever timer fires it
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
        this.passFailures = 0
      } catch (err) {
        console.error('Sync failed', err)
        // no user once `stop` ran, so there is nothing to retry
        if (this.userId) {
          this.passFailures++
          this.schedule(
            backoff(
              this.passFailures,
              this.deps.retryDelay ?? DEFAULT_RETRY_DELAY,
            ),
            true,
          )
        }
      } finally {
        this.running = undefined
        this.updateBusy()
      }
    })()
    this.updateBusy()
    return this.running
  }

  /**
   * Update `status.working`, `status.busy` and `status.offline`, and resolve `idle` when there is no work left
   */
  private updateBusy() {
    const working =
      this.running !== undefined ||
      (this.timer !== undefined && !this.timerIsRetry) ||
      this.background.size > 0 ||
      // a stream opening or applying a message is work, and a closed one still has `onClosed` to run. waiting for the server is not
      [...this.connections.values()].some(
        (c) => c.opening || c.applying || c.status === 'closed',
      )
    this.status.working = working
    const expectsServer =
      this.status.syncing !== null && !this.status.sessionEnded
    // a stream in backoff has no connection, so a connection that isn't live waits for its initial sync
    this.status.busy =
      this.status.starting ||
      (expectsServer &&
        this.status.online &&
        (working ||
          [...this.connections.values()].some((c) => c.status !== 'live')))
    // a held wallet has no entry, since waiting out another session's rotation is not offline
    this.status.offline =
      expectsServer &&
      (!this.status.online ||
        [...this.retries.values()].some((r) => r.at > Date.now()))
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
   * Resolves once `status.working` is false
   */
  idle(): Promise<void> {
    if (!this.status.working) {
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => this.idleWaiters.add(resolve))
  }

  /**
   * Count `work` as busy until it settles. For work outside a pass that nothing awaits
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
   * Open the needed streams, close the others, and start the upload loops of the streams with queued rows
   */
  private async pass() {
    const userId = this.userId
    const wanted =
      userId && this.status.online
        ? await this.wanted(userId)
        : new Map<string, DomainType>()

    for (const [domainId, connection] of this.connections) {
      if (!wanted.has(domainId)) {
        connection.close()
        this.connections.delete(domainId)
      }
    }
    // we forget the wait of a wallet nothing asks for. asking for the wallet again tries its stream again
    for (const waits of [this.retries, this.uploadHolds]) {
      for (const domainId of waits.keys()) {
        if (!wanted.has(domainId)) {
          waits.delete(domainId)
        }
      }
    }
    for (const [walletId, hold] of this.lockHolds) {
      if (hold.until <= Date.now()) {
        this.lockHolds.delete(walletId)
      }
    }

    // a wallet's stream needs the user's own grant on the server. a wallet waiting for issuer verification still downloads
    const unverified = unverifiedWallets()
    const unclaimed = userId
      ? (
          await this.store.queuedWallets(syncTables.wallet_grants_held, userId)
        ).filter((id) => !unverified.includes(id))
      : []
    for (const [domainId, domainType] of wanted) {
      if (domainType === 'wallet' && unclaimed.includes(domainId)) {
        continue
      }
      this.connect(domainType, domainId)
    }
    for (const [domainId, domainType] of wanted) {
      if (
        this.connections.has(domainId) &&
        tablesOf(domainType).some((table) => this.queued.get(table.sqlName))
      ) {
        this.startUpload(domainId)
      }
    }

    this.updateLive()
    this.wakeForNextChange()
  }

  /**
   * Get the domains to open a stream for, with their domain type
   */
  private async wanted(userId: string): Promise<Map<string, DomainType>> {
    // its grants decide which wallets we can open
    const wanted = new Map<string, DomainType>([[userId, 'user']])
    for (const walletIds of this.demands.values()) {
      for (const walletId of walletIds) {
        wanted.set(walletId, 'wallet')
      }
    }
    // local writes upload whatever page is shown
    for (const table of tablesOf('wallet')) {
      if (this.queued.get(table.sqlName)) {
        for (const walletId of await this.store.queuedDomains(table)) {
          wanted.set(walletId, 'wallet')
        }
      }
    }
    return wanted
  }

  private connect(domainType: DomainType, domainId: string) {
    if (
      // the engine stopped during the pass
      !this.userId ||
      this.status.sessionEnded ||
      this.connections.has(domainId) ||
      this.status.refused.includes(domainId) ||
      this.held(domainId) ||
      (this.retries.get(domainId)?.at ?? 0) > Date.now()
    ) {
      return
    }
    const withDeleted = this.withDeleted.get(domainId) ?? []
    const connection = new Connection(domainType, domainId, {
      open: this.deps.open,
      store: this.store,
      withDeleted,
      onApplied: (table, rows) => this.onApplied(table, rows),
      onDiscarded: (table, rows, refused) =>
        this.onDiscarded(table, rows, refused),
      onLive: (c, table) => {
        // a replaced connection would clear the request of the one replacing it
        if (
          c.status === 'live' &&
          withDeleted.length > 0 &&
          this.connections.get(domainId) === c
        ) {
          this.withDeleted.delete(domainId)
        }
        this.onLive(c, table)
      },
      onChange: () => this.updateBusy(),
    })
    const openedAt = Date.now()
    this.connections.set(domainId, connection)
    void connection.closed.then(() => this.onClosed(connection, openedAt))
  }

  /**
   * Get the wallets of `rows` of `table` uploaded on `connection`
   */
  private walletsOf(
    connection: Connection,
    table: ClientSyncTable,
    rows: Row[],
  ): string[] {
    if (rows.length === 0) {
      return []
    }
    if (connection.domainType === 'wallet') {
      return [connection.domainId]
    }
    return table.walletKey
      ? [...new Set(rows.map((row) => row[table.walletKey!] as string))]
      : []
  }

  /**
   * Returns true if the hold on `walletId` counts, so its stream stays closed and its rows stay out of uploads
   */
  private held(walletId: string): boolean {
    const hold = this.lockHolds.get(walletId)
    return (
      hold !== undefined &&
      hold.until > Date.now() &&
      (!hold.seen || this.status.rotations[walletId] === hold.leaseId)
    )
  }

  /**
   * Hold `walletId`, which the server refused because of the rotation lock `leaseId`
   *
   * The refusal can arrive after the lock was released or taken over. We read the wallet's flag from the server, and end the hold if the flag no longer carries `leaseId`
   */
  private holdWallet(walletId: string, leaseId: string) {
    const hold = {
      leaseId,
      seen: this.status.rotations[walletId] === leaseId,
      until: Date.now() + LOCK_HOLD_DURATION,
    }
    this.lockHolds.set(walletId, hold)
    void this.track(
      (async () => {
        try {
          const wire = await this.deps.findWallets([walletId])
          // the lock was released or taken over since the refusal, or the wallet is no longer ours to read
          if (
            toRaw(this.lockHolds.get(walletId)) === hold &&
            wire.find((row) => row.id === walletId)?.rotationLease !== leaseId
          ) {
            this.lockHolds.delete(walletId)
          }
        } catch (err) {
          console.error(
            `Failed to read the rotation flag of wallet ${walletId}`,
            err,
          )
        }
        this.schedule()
      })(),
    )
  }

  /**
   * Reconnect the stream of `walletId` now, and upload its rows again, without waiting out its backoff or the end of a rotation
   */
  retryWallet(walletId: string) {
    this.lockHolds.delete(walletId)
    this.retries.delete(walletId)
    this.releaseUploads(walletId)
    this.schedule()
  }

  /**
   * End the upload holds of the streams that may carry refused rows of `walletId`. Those are the wallet's own stream and the user's
   *
   * A hold keeps its `clockAhead`, because ending the wait doesn't set the clock right. The flag clears once a batch comes back with nothing kept
   */
  private releaseUploads(walletId: string) {
    for (const domainId of [walletId, this.userId]) {
      const hold = domainId ? this.uploadHolds.get(domainId) : undefined
      if (hold) {
        this.uploadHolds.set(domainId!, { ...hold, attempts: 0, at: 0 })
      }
    }
  }

  /**
   * Check whether the session is still valid, and stop reconnecting if not
   *
   * At most one probe runs at a time, and none while offline or not syncing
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
   * Unwrap the domain keys of the grants of `userId` selected by `which`, and store the changed key sources
   *
   * @returns Wallets whose grants were checked, whether their key changed or not
   */
  private async unwrap(
    userId: string,
    which: (grant: WalletGrant) => boolean,
  ): Promise<string[]> {
    const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
    const held = grants.filter((grant) => grant.userId === userId)
    // all grants of a wallet, because accepting one depends on the others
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
      // busy until `handleClosed` is done, because not every path schedules a pass
      this.updateBusy()
    }
  }

  private handleClosed(connection: Connection, openedAt: number) {
    const { domainId } = connection
    if (this.connections.get(domainId) === connection) {
      this.connections.delete(domainId)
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
      // closed without an error, like a refused WebSocket upgrade. only HTTP tells an ended session from a network failure
      void this.track(this.probeSession())
    }
    const wallet = connection.domainType === 'wallet'
    const leaseId = connection.error?.leaseId
    // without a lease, nobody holds the lock, so we back off like for any other failure
    if (wallet && code === 'unavailable' && leaseId) {
      this.holdWallet(domainId, leaseId)
    } else if (code === 'permission_denied' || code === 'not_found') {
      if (wallet && code === 'not_found') {
        void this.track(this.walletGone(domainId))
      }
      // retried once grants change, see onApplied
      this.status.refused = [...this.status.refused, domainId]
    } else {
      const attempts =
        Date.now() - openedAt > STABLE_AFTER
          ? 0
          : (this.retries.get(domainId)?.attempts ?? 0) + 1
      const delay = backoff(
        attempts,
        this.deps.retryDelay ?? DEFAULT_RETRY_DELAY,
      )
      this.retries.set(domainId, { attempts, at: Date.now() + delay })
    }
    this.schedule()
  }

  /**
   * Handle a wallet the server no longer has, such as one deleted while offline
   *
   * We drop its grant and forget its key, like for revoked access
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
   * Start the upload loop of the stream of `domainId`, or have the running one check the outbox again before it ends
   *
   * The loop ends when nothing is left to upload, or when the rows left are held back. The next pass starts it again once those rows can be uploaded
   */
  private startUpload(domainId: string) {
    if (this.status.uploading.includes(domainId)) {
      this.uploadRequests.add(domainId)
      return
    }
    this.status.uploading = [...this.status.uploading, domainId]
    void this.track(
      (async () => {
        try {
          while (
            (await this.uploadBatch(domainId)) ||
            this.uploadRequests.delete(domainId)
          ) {}
        } catch (err) {
          console.error(`Failed to upload to ${domainId}`, err)
        } finally {
          this.status.uploading = this.status.uploading.filter(
            (id) => id !== domainId,
          )
        }
      })(),
    )
  }

  /**
   * Upload one batch of the queued rows of the stream of `domainId`, across its tables
   *
   * @returns True if the batch was stored and more rows may be waiting
   */
  private async uploadBatch(domainId: string): Promise<boolean> {
    const connection = this.connections.get(domainId)
    if (
      !connection ||
      connection.status === 'closed' ||
      !this.userId ||
      (this.uploadHolds.get(domainId)?.at ?? 0) > Date.now()
    ) {
      return false
    }
    // a wallet waiting for issuer verification has no key, or an outdated one
    const unverified = unverifiedWallets()
    if (
      connection.domainType === 'wallet' &&
      (!this.grantIssuersComplete() || unverified.includes(domainId))
    ) {
      return false
    }
    const segments = await this.store.queuedBatch(
      connection.tables,
      domainId,
      UPLOAD_BATCH_SIZE,
      {
        unsealable: unverified,
        held: [...this.lockHolds.keys()].filter((id) => this.held(id)),
      },
    )
    if (segments.length === 0) {
      return false
    }

    let refused: sync.RefusedRow[]
    try {
      refused = await connection.upload(segments)
    } catch {
      // the stream closed, and `onClosed` reconnects it. the batch stays queued
      return false
    }

    const now = Date.now()
    // the lease each wallet's rows were refused for
    const locked = new Map<string, string>()
    let clockAhead = false
    let held = 0
    for (const { table, rows } of segments) {
      const refusal = (row: Row) =>
        refused.find((r) => r.table === table.name && r.id === row.id)
      const accepted = rows.filter((row) => !refusal(row))
      // the connection deleted the rows refused for good. the others may be accepted once a rotation ends or the server's clock catches up
      const kept = rows.filter(
        (row) =>
          refusal(row) && !FINAL_REFUSALS.includes(refusal(row)!.error.code),
      )
      // refused for another session's lock. we hold their wallet, so they stay out of the next batches and don't hold back the other rows
      // a refusal without a lease means nobody holds the lock, such as after another session took over our rotation and ended it. those rows wait out the backoff until our rotation is abandoned
      // a deletion goes into the next batches even while its wallet is held, so it waits out the backoff too
      const unavailable = kept.filter(
        (row) =>
          refusal(row)!.error.code === 'unavailable' &&
          refusal(row)!.error.leaseId &&
          !row.deleted,
      )
      for (const row of unavailable) {
        for (const walletId of this.walletsOf(connection, table, [row])) {
          locked.set(walletId, refusal(row)!.error.leaseId!)
        }
      }
      await this.store.unqueue(table, accepted)

      const ahead = kept.filter(
        (row) => refusal(row)!.error.code === 'out_of_range',
      )
      // signed into the grant, so we can't date it again. the server accepts it once its clock is close enough to ours
      const signedAhead = ahead.filter(
        (row) => row.grantedAt instanceof Date && row.grantedAt.valueOf() > now,
      )
      // stamped while the clock was ahead. the clock is right again now
      const stampedAhead = ahead.filter(
        (row) =>
          !signedAhead.includes(row) && (row.opTime as Date).valueOf() > now,
      )
      const datedAhead = ahead.some(
        (row) => !signedAhead.includes(row) && !stampedAhead.includes(row),
      )
      if (signedAhead.length > 0) {
        console.warn(
          `The server refused ${table.name} rows signed while this device's clock was ahead, sending them again later`,
        )
      }
      if (stampedAhead.length > 0) {
        console.warn(
          `The server refused ${table.name} rows stamped while this device's clock was ahead, dating them again`,
        )
        // a row edited since keeps its date, and is refused and dated again on its next upload
        await this.store.restamp(table, stampedAhead)
      }
      if (datedAhead) {
        console.warn(
          `The server refused ${table.name} rows dated by this device's clock, which is ahead of the server's`,
        )
        clockAhead = true
      }
      // refused for a parent refused earlier in the batch, so it goes again with the parent, or alone once the parent is dropped
      const orphans = kept.filter(
        (row) => refusal(row)!.error.code === 'aborted',
      )
      held +=
        kept.length - unavailable.length - stampedAhead.length - orphans.length
    }
    for (const [walletId, leaseId] of locked) {
      this.holdWallet(walletId, leaseId)
    }

    if (held === 0) {
      this.uploadHolds.delete(domainId)
      return true
    }
    const attempts = (this.uploadHolds.get(domainId)?.attempts ?? 0) + 1
    this.uploadHolds.set(domainId, {
      attempts,
      at:
        Date.now() +
        backoff(attempts, this.deps.retryDelay ?? DEFAULT_RETRY_DELAY),
      clockAhead,
    })
    this.wakeForNextChange()
    return false
  }

  /**
   * Report rows the server refused for good, and forget the keys of the held grants among them
   *
   * The connection deleted the rows. The server pushes its version of them, and `onApplied` unwraps a grant it brings back
   */
  private async onDiscarded(
    table: ClientSyncTable,
    rows: Row[],
    refused: sync.RefusedRow[],
  ) {
    for (const row of rows) {
      const reason = refused.find(
        (r) => r.table === table.name && r.id === row.id,
      )!.error.message
      console.warn(
        `The server refused ${table.name} row ${row.id} for good, going back to the server's version: ${reason}`,
      )
    }
    this.status.dropped = [
      ...this.status.dropped,
      ...rows.map((row) => ({ table: table.name, id: row.id as string })),
    ]
    const userId = this.userId
    if (table.table !== walletGrants || !userId) {
      return
    }
    const wallets = new Set(
      rows
        .filter((row) => row.userId === userId)
        .map((row) => row.walletId as string),
    )
    if (wallets.size === 0) {
      return
    }
    // `unwrap` skips a wallet without a held grant, so it would keep its key
    const { grants } = await this.store.grantsAndKnownUsers()
    for (const walletId of wallets) {
      if (
        !grants.some(
          (grant) => grant.userId === userId && grant.walletId === walletId,
        )
      ) {
        forgetDomainKey(walletId)
      }
    }
    // logged by `rekey`
    await this.rekey((grant) => wallets.has(grant.walletId)).catch(() => {})
  }

  private async onApplied(table: ClientSyncTable, rows: Row[]) {
    // known users are handled by the live query in `start`
    if (rows.length === 0 || table.table !== walletGrants) {
      return
    }
    const ids = new Set(rows.map((row) => row.id))
    // logged by `rekey`, and retried on the next start
    await this.rekey((grant) => ids.has(grant.id)).catch(() => {})
    if (this.userId && rows.some((row) => row.deleted)) {
      await this.store.deleteWalletsLeftElsewhere(this.userId)
    }
  }

  /**
   * Unwrap again the grants issued by these peers
   */
  private onKnownUsers(userIds: string[]) {
    const peers = new Set(userIds)
    // include removed peers, so we forget the keys from their grants
    const changed = new Set([...peers, ...this.knownPeers])
    this.knownPeers = peers
    // logged by `rekey`
    void this.track(this.rekey((grant) => changed.has(grant.grantedBy))).catch(
      () => {},
    )
  }

  /**
   * Unwrap again the grants selected by `which`, and open what the new keys give access to
   *
   * Runs one at a time, because each run reads the key sources the previous one stores
   *
   * @param reach Whether to open what the new keys give access to. False while starting
   */
  private rekey(
    which: (grant: WalletGrant) => boolean,
    reach = true,
  ): Promise<void> {
    const run = this.rekeying.then(() => this.rekeyGrants(which, reach))
    // the next run waits for this one even if it fails
    this.rekeying = run.catch((err) =>
      console.error('Failed to unwrap grants again', err),
    )
    return run
  }

  /**
   * Unwrap again the grants selected by `which`, and open what the new keys give access to
   *
   * @param reach Whether to open what the new keys give access to. False while starting
   */
  private async rekeyGrants(
    which: (grant: WalletGrant) => boolean,
    reach: boolean,
  ) {
    if (!this.userId) {
      return
    }
    const touched = await this.unwrap(this.userId, which)

    if (touched.length === 0 || !reach) {
      return
    }
    // a new key may open a refused stream, an unopened row, or a missing wallet
    this.status.refused = []
    // a changed grant may end the access to the wallet
    for (const walletId of touched) {
      this.releaseUploads(walletId)
    }
    await this.retryUndecoded()
    void this.track(this.fetchWallets(touched))
    this.schedule()
  }

  /**
   * Returns true if the user's stream completed its initial sync, so we know every grant and the peers who issued them
   */
  private grantIssuersComplete(): boolean {
    return !!this.userId && this.connections.get(this.userId)?.status === 'live'
  }

  private onLive(connection: Connection, table: ClientSyncTable) {
    const key = cursorKey(table, connection.domainId)
    if (!this.status.caughtUp.includes(key)) {
      this.status.caughtUp = [...this.status.caughtUp, key]
    }
    this.updateLive()
    if (connection.status !== 'live') {
      return
    }
    if (connection.domainType === 'user') {
      void this.track(this.fetchWallets())
      // uploads sealed under a domain key were waiting for this
      this.schedule()
    }
  }

  /**
   * Fetch the server's rows of wallets we hold a key for
   *
   * The `wallets` stream only pushes a row when it changes. So it never delivers a wallet a new grant gives access to, or the changes made while our grant was gone
   *
   * @param ids Wallets to fetch. Defaults to wallets we hold a grant on but don't store
   */
  private async fetchWallets(ids?: string[]) {
    const userId = this.userId
    if (!userId) {
      return
    }
    try {
      // a wallet without a key can't be opened yet. it is fetched by the pass that unwraps its key
      const wanted = (ids ?? (await this.store.missingWallets(userId))).filter(
        (id) => getDomainKey(id),
      )
      if (wanted.length === 0) {
        return
      }
      const wire = await this.deps.findWallets(wanted)
      // the stream isn't the only source of the rotation flag
      await this.store.saveRotationFlags(wire)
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
   * Retry opening the unopened rows, and store those that open now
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
          table.domainType === 'wallet' ? domain : undefined,
        )
        await this.onApplied(table, rows)
      }
    }
  }

  /**
   * Keep the streams of the offline wallets open, so their local copy is complete if access is lost
   */
  private onOffline(walletIds: string[]) {
    this.setDemand('offline', walletIds)
  }

  private onRevoked(walletIds: string[]) {
    this.status.revoked = walletIds
  }

  /**
   * A changed flag may end the hold on a wallet
   */
  private onRotations(rows: { wallet_id: string; lease_id: string }[]) {
    this.status.rotations = Object.fromEntries(
      rows.map((row) => [row.wallet_id, row.lease_id]),
    )
    for (const [walletId, hold] of this.lockHolds) {
      if (this.status.rotations[walletId] === hold.leaseId) {
        hold.seen = true
      }
    }
    this.schedule()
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

  // schedule a pass for the next reconnection retry
  private wakeForNextChange() {
    const now = Date.now()
    const wakes = [
      ...[...this.retries.values(), ...this.uploadHolds.values()].map(
        (r) => r.at,
      ),
      ...[...this.lockHolds.values()].map((hold) => hold.until),
    ].filter((at) => at > now)
    if (wakes.length > 0) {
      this.schedule(Math.min(...wakes) - now + 1, true)
    }
  }
}
