import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { computed, reactive, watch } from 'vue'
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
import { Connection, type OpenStream } from './connection'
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
 * Delay in ms before we try the streams of a locked wallet again. Covers a rotation whose end we missed
 */
const LOCKED_RETRY_DELAY = 5 * 60 * 1000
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

/**
 * Returns true if the rows of `table` are sealed under a wallet's domain key
 */
function sealsUnderDomainKey(table: ClientSyncTable): boolean {
  return table.wallet !== null && table.plaintext !== null
}

// wallet streams need the user's own grant on the server, which is uploaded at a lower level
const FIRST_WALLET_LEVEL = Math.min(
  ...syncTableList.filter((t) => t.scope === 'wallet').map((t) => t.level),
) as SyncLevel

// plain SQL, because the live query system needs it
const QUEUED_QUERY =
  'SELECT table_name, count(*)::int AS count FROM sync_outbox GROUP BY table_name'
const PEERS_QUERY = 'SELECT user_id FROM known_users WHERE NOT deleted'
const OFFLINE_QUERY = 'SELECT wallet_id FROM offline_wallets'
/**
 * Wallets shared with the user whose grant is dropped, with rows still stored here
 *
 * The owner's own dropped grant means a deleted wallet instead, handled by `deleteWalletsLeftElsewhere`
 */
const REVOKED_QUERY = `SELECT g.wallet_id FROM wallet_grants g
  JOIN wallets w ON w.id = g.wallet_id AND NOT w.deleted
  WHERE g.user_id = $1 AND g.granted_by <> $1 AND g.deleted`

/**
 * Syncs the local database with the server. The app only writes to PGlite and declares the tables it needs
 *
 * Downloads: we open every demanded stream, plus `wallet_grants_held` and `known_users`. Each stream resumes from its own cursor
 *
 * Keys: we unwrap held grants on start, when they arrive, and when their issuer's known-user entry changes. Rows that can't be opened are stored and retried when the keys change
 *
 * Uploads: triggers fill the outbox. We open the streams it needs, and each stream uploads in its own loop, one batch at a time. A wallet uploads a level only once its lower levels are uploaded, while other wallets upload in parallel. The server never pushes our own writes back, so an acknowledgement moves the cursor and is handled like the rows arriving
 *
 * Rotations: a wallet another session rotates is refused as `unavailable`, and its rows stay queued (docs/security-whitepaper.md, Section 8.3). We upload nothing sealed under a domain key until `wallet_grants_held` and `known_users` are live, because a rotation may have changed the key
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
     * Wallets the server refused because another session rotates them. Cleared when a stream goes live or an upload is accepted
     */
    locked: [] as string[],
    /**
     * Flags telling what a missing row means. While false, it may not be here yet. Once true, it doesn't exist
     */
    complete: {
      /**
       * True once every stored grant is unwrapped. A wallet still without a domain key is unreadable
       */
      domainKeys: false,
      /**
       * True once the open `wallet_grants_held` and `known_users` streams are live. A grant whose issuer still isn't a known user needs verification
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
     * Streams that completed an initial sync since the engine started, as `${table}:${domainId}`. A stream stays in it when it reconnects
     */
    caughtUp: [] as string[],
    /**
     * Streams the server refused before going live, as `${table}:${domainId}`. They reopen only when the grants change
     */
    refused: [] as string[],
    /**
     * Wallets shared with the user whose grant was dropped, with rows still stored here. They stay until the user keeps or deletes the wallet
     */
    revoked: [] as string[],
    /**
     * Streams running an upload loop, as `${table}:${domainId}`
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
  private demands = new Map<string, Demand>()
  private connections = new Map<string, Connection>()
  /**
   * Reconnection backoff per stream. Going live keeps it, so a stream the server ends after every reconnection still backs off. It resets once a stream stays open for `STABLE_AFTER`
   */
  private retries = new Map<string, { attempts: number; at: number }>()
  /**
   * When each stream may upload again, after the server refused rows of its last batch that it may accept later. The backoff grows while those rows stay refused, and resets once a batch has none
   *
   * `clockAhead` is true if the server refused a row dated by the current clock as ahead of its own
   *
   * `retryWallet` and a change of a wallet's grants end the wait sooner
   */
  private uploadHolds = reactive(
    new Map<string, { attempts: number; at: number; clockAhead: boolean }>(),
  )
  /**
   * When we try the streams of each locked wallet again, in case the end of the rotation never reaches us
   *
   * `retryWallet` and a change of the wallet's grants end the wait sooner
   */
  private lockedUntil = new Map<string, number>()
  /**
   * How many times `retryWallet` ran, per wallet
   */
  private walletRetries = new Map<string, number>()
  /**
   * Outbox entries per SQL table name
   */
  private queued = new Map<string, number>()
  /**
   * Streams that ask the server for their deleted rows on their next initial sync, as `${table}:${domainId}`
   */
  private withDeleted = new Set<string>()
  /**
   * Streams whose upload loop was asked to run again while running. The loop checks the outbox once more before it ends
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
        this.lockedUntil.clear()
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
    this.status.dropped = []
    this.retries.clear()
    this.uploadHolds.clear()
    this.lockedUntil.clear()
    this.walletRetries.clear()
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
   * @param walletIds Wallets whose wallet tables to sync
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
    this.setDemand(source, tables, walletIds)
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
   * Stays false after one initial sync, even if a stream reconnects. Refused streams and the streams of a wallet another session rotates count as caught up. Also false while offline or not syncing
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
      const domains = syncTables[name].scope === 'user' ? [userId] : walletIds
      return domains.some((domainId) => {
        const key = `${name}:${domainId}`
        return (
          !this.status.caughtUp.includes(key) &&
          !this.status.refused.includes(key) &&
          !this.status.locked.includes(domainId)
        )
      })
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
      for (const domainId of table.scope === 'user' ? [userId] : walletIds) {
        const key = `${name}:${domainId}`
        if (this.uploadHolds.get(key)?.clockAhead) {
          throw new Error(
            `${key} can't upload, because this device's clock is ahead of the server's`,
          )
        }
        if (this.connections.get(key)?.status !== 'live') {
          return `${key} has not caught up`
        }
        // answers without a query while a large upload runs
        if (this.status.uploading.includes(key)) {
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
   * Close the streams `keys`, and reopen them asking for their deleted rows
   *
   * Each stream downloads again from its cursor, plus every deleted row a first sync leaves out
   */
  private async downloadAgain(keys: string[]) {
    const closing = keys.flatMap((key) => {
      this.withDeleted.add(key)
      const connection = this.connections.get(key)
      if (!connection) {
        return []
      }
      connection.close()
      this.connections.delete(key)
      return [connection]
    })
    await Promise.all(closing.map((c) => c.closed))
    this.updateLive()
    this.schedule()
  }

  /**
   * Download `walletId` again, including deleted rows a first sync leaves out
   */
  async resync(walletId: string) {
    await this.downloadAgain(WALLET_TABLES.map((name) => `${name}:${walletId}`))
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
    await this.downloadAgain([`${syncTables.known_users.name}:${userId}`])
  }

  /**
   * Set the streams `source` needs. The next pass opens and closes streams to match
   *
   * @param source Who needs the streams, such as the router
   * @param tables Empty to clear the demand
   * @param walletIds Wallets whose wallet tables to open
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
      userId && this.status.online ? await this.wanted(userId) : new Map()

    for (const [key, connection] of this.connections) {
      if (!wanted.has(key)) {
        connection.close()
        this.connections.delete(key)
      }
    }
    for (const waits of [this.retries, this.uploadHolds]) {
      for (const key of waits.keys()) {
        if (!wanted.has(key)) {
          waits.delete(key)
        }
      }
    }
    // we forget the wait of a wallet nothing asks for. asking for the wallet again tries its streams again
    for (const walletId of this.lockedUntil.keys()) {
      if (
        ![...wanted.values()].some(
          (t) => t.table.scope === 'wallet' && t.domainId === walletId,
        )
      ) {
        this.lockedUntil.delete(walletId)
      }
    }

    // a wallet stream needs the user's own grant on the server. a wallet waiting for issuer verification still downloads
    const heldBack = unverifiedWallets()
    const unclaimed = userId
      ? [...(await this.queuedBelow(FIRST_WALLET_LEVEL, userId))].filter(
          (id) => !heldBack.includes(id),
        )
      : []
    for (const target of wanted.values()) {
      if (
        target.table.scope === 'wallet' &&
        unclaimed.includes(target.domainId)
      ) {
        continue
      }
      this.connect(target)
    }
    for (const target of wanted.values()) {
      if (
        this.queued.get(target.table.sqlName) &&
        this.connections.has(target.key)
      ) {
        this.startUpload(target)
      }
    }

    this.updateLive()
    this.wakeForNextChange()
  }

  /**
   * Get the wallets with rows queued at a level below `level`
   *
   * Reads the outbox rather than `queued`, which a live query updates only after a change
   */
  private async queuedBelow(level: SyncLevel, userId: string) {
    const wallets = new Set<string>()
    for (const table of syncTableList) {
      if (table.level >= level) {
        continue
      }
      const queued =
        table.scope === 'wallet'
          ? await this.store.queuedDomains(table)
          : await this.store.queuedWallets(table, userId)
      for (const walletId of queued) {
        wallets.add(walletId)
      }
    }
    return wallets
  }

  private async wanted(userId: string) {
    const wanted = new Map<string, Target>()
    const add = (table: ClientSyncTable, domainId: string) => {
      const key = `${table.name}:${domainId}`
      wanted.set(key, { key, table, domainId })
    }

    // grants decide which wallets we can open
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

    // local writes upload whatever page is shown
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
      // the engine stopped during the pass
      !this.userId ||
      this.status.sessionEnded ||
      this.connections.has(key) ||
      this.status.refused.includes(key) ||
      (this.retries.get(key)?.at ?? 0) > Date.now() ||
      (target.table.scope === 'wallet' &&
        (this.lockedUntil.get(target.domainId) ?? 0) > Date.now())
    ) {
      return
    }
    const withDeleted = this.withDeleted.has(key)
    const connection = new Connection(key, target.table, target.domainId, {
      open: this.deps.open,
      store: this.store,
      withDeleted,
      onApplied: (c, rows) => this.onApplied(c.table, rows),
      onDiscarded: (c, rows, refused) => this.onDiscarded(c, rows, refused),
      onLive: (c) => {
        if (withDeleted) {
          this.withDeleted.delete(key)
        }
        this.onLive(c)
      },
      onRotationsCleared: (walletIds) => {
        for (const walletId of walletIds) {
          this.retryWallet(walletId)
        }
      },
      onChange: () => this.updateBusy(),
    })
    const openedAt = Date.now()
    const walletRetries = this.walletRetries.get(target.domainId) ?? 0
    this.connections.set(key, connection)
    void connection.closed.then(() =>
      this.onClosed(connection, openedAt, walletRetries),
    )
  }

  /**
   * Get the wallets of `rows` uploaded on `connection`
   */
  private walletsOf(connection: Connection, rows: Row[]): string[] {
    const { table, domainId } = connection
    if (rows.length === 0) {
      return []
    }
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
    for (const walletId of walletIds) {
      this.lockedUntil.delete(walletId)
    }
    if (walletIds.some((id) => this.status.locked.includes(id))) {
      this.status.locked = this.status.locked.filter(
        (id) => !walletIds.includes(id),
      )
    }
  }

  /**
   * Reconnect the streams of `walletId` now, and upload their rows again, without waiting out their backoff or the end of a rotation
   */
  retryWallet(walletId: string) {
    this.unmarkLocked([walletId])
    this.walletRetries.set(
      walletId,
      (this.walletRetries.get(walletId) ?? 0) + 1,
    )
    for (const key of this.retries.keys()) {
      if (key.endsWith(`:${walletId}`)) {
        this.retries.delete(key)
      }
    }
    this.releaseUploads(walletId)
    this.schedule()
  }

  /**
   * End the upload holds of the streams that may carry refused rows of `walletId`. Those are the wallet's own streams and the streams scoped to the user
   *
   * A hold keeps its `clockAhead`, because ending the wait doesn't set the clock right. The flag clears once a batch comes back with nothing kept
   */
  private releaseUploads(walletId: string) {
    for (const [key, hold] of this.uploadHolds) {
      if (key.endsWith(`:${walletId}`) || key.endsWith(`:${this.userId}`)) {
        this.uploadHolds.set(key, { ...hold, attempts: 0, at: 0 })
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

  /**
   * @param walletRetries How many times `retryWallet` had run on the stream's domain when the stream opened
   */
  private onClosed(
    connection: Connection,
    openedAt: number,
    walletRetries: number,
  ) {
    try {
      this.handleClosed(connection, openedAt, walletRetries)
    } finally {
      // busy until `handleClosed` is done, because not every path schedules a pass
      this.updateBusy()
    }
  }

  private handleClosed(
    connection: Connection,
    openedAt: number,
    walletRetries: number,
  ) {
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
      // closed without an error, like a refused WebSocket upgrade. only HTTP tells an ended session from a network failure
      void this.track(this.probeSession())
    }
    const locked = connection.table.scope === 'wallet' && code === 'unavailable'
    if (locked) {
      // the rotation may have ended after the server refused this stream. if `retryWallet` ran since the stream opened, we open it again at once instead of waiting
      if (
        (this.walletRetries.get(connection.domainId) ?? 0) === walletRetries
      ) {
        this.markLocked([connection.domainId])
        this.lockedUntil.set(
          connection.domainId,
          Date.now() + LOCKED_RETRY_DELAY,
        )
      }
    } else if (
      connection.table.scope === 'wallet' &&
      (code === 'permission_denied' || code === 'not_found')
    ) {
      // access or the wallet is gone, so no rotation is pending. the stream never goes live, so we clear the mark here
      this.unmarkLocked([connection.domainId])
      if (code === 'not_found') {
        void this.track(this.walletGone(connection.domainId))
      }
    }
    if (code === 'permission_denied' || code === 'not_found') {
      // retried once grants change, see onApplied
      this.status.refused = [...this.status.refused, key]
    } else if (!locked) {
      const attempts =
        Date.now() - openedAt > STABLE_AFTER
          ? 0
          : (this.retries.get(key)?.attempts ?? 0) + 1
      const delay = backoff(
        attempts,
        this.deps.retryDelay ?? DEFAULT_RETRY_DELAY,
      )
      this.retries.set(key, { attempts, at: Date.now() + delay })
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
   * Start the upload loop of `target`, or have the running one check the outbox again before it ends
   *
   * The loop ends when nothing is left to upload, or when the rows left are held back. The next pass starts it again once those rows can be uploaded
   */
  private startUpload(target: Target) {
    const { key } = target
    if (this.status.uploading.includes(key)) {
      this.uploadRequests.add(key)
      return
    }
    this.status.uploading = [...this.status.uploading, key]
    void this.track(
      (async () => {
        try {
          while (
            (await this.uploadBatch(target)) ||
            this.uploadRequests.delete(key)
          ) {}
        } catch (err) {
          console.error(`Failed to upload to ${key}`, err)
        } finally {
          this.status.uploading = this.status.uploading.filter((k) => k !== key)
        }
      })(),
    )
  }

  /**
   * Upload one batch of the queued rows of `target`, except for wallets with a lower level still queued
   *
   * @returns True if the batch was stored and more rows may be waiting
   */
  private async uploadBatch(target: Target): Promise<boolean> {
    const { table, domainId, key } = target
    const connection = this.connections.get(key)
    const userId = this.userId
    if (
      !connection ||
      connection.status === 'closed' ||
      !userId ||
      (this.uploadHolds.get(key)?.at ?? 0) > Date.now()
    ) {
      return false
    }
    const sealed = sealsUnderDomainKey(table)
    if (sealed && !this.grantIssuersComplete()) {
      return false
    }
    // a wallet waiting for issuer verification has no key, or an outdated one
    const heldBack = [
      ...(await this.queuedBelow(table.level, userId)),
      ...(sealed ? unverifiedWallets() : []),
    ]
    if (table.scope === 'wallet' && heldBack.includes(domainId)) {
      return false
    }

    const rows = await this.store.queuedRows(
      table,
      domainId,
      UPLOAD_BATCH_SIZE,
      heldBack,
    )
    if (rows.length === 0) {
      return false
    }
    // a transaction queueing a parent with its child may have committed between the two queries
    const queuedNow = await this.queuedBelow(table.level, userId)
    if (
      this.walletsOf(connection, rows).some((walletId) =>
        queuedNow.has(walletId),
      )
    ) {
      return true
    }

    let refused: sync.RefusedRow[]
    try {
      refused = await connection.upload(rows)
    } catch {
      // the stream closed, and `onClosed` reconnects it. the batch stays queued
      return false
    }
    const refusedRow = (row: Row) => refused.find((r) => r.id === row.id)
    const accepted = rows.filter((row) => !refusedRow(row))
    // the connection deleted the rows refused for good. the others may be accepted once a rotation ends or the server's clock catches up
    const kept = rows.filter(
      (row) =>
        refusedRow(row) &&
        !FINAL_REFUSALS.includes(refusedRow(row)!.error.code),
    )
    const locked = this.walletsOf(
      connection,
      kept.filter((row) => refusedRow(row)!.error.code === 'unavailable'),
    )
    await this.store.unqueue(table, accepted)
    this.unmarkLocked(
      this.walletsOf(connection, accepted).filter(
        (walletId) => !locked.includes(walletId),
      ),
    )

    const now = Date.now()
    const ahead = kept.filter(
      (row) => refusedRow(row)!.error.code === 'out_of_range',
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
    const clockAhead = ahead.some(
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
    if (clockAhead) {
      console.warn(
        `The server refused ${table.name} rows dated by this device's clock, which is ahead of the server's`,
      )
    }

    const held = kept.filter((row) => !stampedAhead.includes(row))
    if (held.length === 0) {
      this.uploadHolds.delete(key)
      return true
    }
    this.markLocked(locked)
    const attempts = (this.uploadHolds.get(key)?.attempts ?? 0) + 1
    this.uploadHolds.set(key, {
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
    connection: Connection,
    rows: Row[],
    refused: sync.RefusedRow[],
  ) {
    const { table } = connection
    for (const row of rows) {
      const reason = refused.find((r) => r.id === row.id)!.error.message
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
    // a changed grant may end a rotation's lock, or the access to the wallet
    for (const walletId of touched) {
      this.lockedUntil.delete(walletId)
      this.releaseUploads(walletId)
    }
    await this.retryUndecoded()
    void this.track(this.fetchWallets(touched))
    this.schedule()
  }

  /**
   * Returns true if the open streams of `KEY_TABLES` completed their initial sync
   */
  private grantIssuersComplete(): boolean {
    return KEY_TABLES.every(
      (name) =>
        this.connections.get(`${name}:${this.userId}`)?.status === 'live',
    )
  }

  private onLive(connection: Connection) {
    if (!this.status.caughtUp.includes(connection.key)) {
      this.status.caughtUp = [...this.status.caughtUp, connection.key]
    }
    this.updateLive()
    if (connection.table.scope === 'wallet') {
      this.unmarkLocked([connection.domainId])
    }
    if ((KEY_TABLES as ReadonlyArray<string>).includes(connection.table.name)) {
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
          table.scope === 'wallet' ? domain : undefined,
        )
        await this.onApplied(table, rows)
      }
    }
  }

  /**
   * Keep every stream of the offline wallets open, so their local copy is complete if access is lost
   *
   * The wallet rows are on the user-scoped `wallets` stream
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

  // schedule a pass for the next reconnection retry
  private wakeForNextChange() {
    const now = Date.now()
    const wakes = [
      ...[...this.retries.values(), ...this.uploadHolds.values()].map(
        (r) => r.at,
      ),
      ...this.lockedUntil.values(),
    ].filter((at) => at > now)
    if (wakes.length > 0) {
      this.schedule(Math.min(...wakes) - now + 1, true)
    }
  }
}
