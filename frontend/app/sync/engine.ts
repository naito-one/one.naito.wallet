import { Duration } from 'luxon'
import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { computed, reactive, toRaw, watch } from 'vue'
import type { SyncCursor, SyncUndecoded } from '../db/schema'
import type { sync } from '../lib/client'
import { keyringChanges } from '../lib/keyring'
import { ACCOUNT_SUSPENDED, FINAL_REFUSALS } from '../lib/shared'
import type { decodeAll, encode } from './codec'
import {
  Connection,
  cursorKey,
  StreamClosedError,
  type OpenStream,
  type PreparedBatch,
  type Segment,
} from './connection'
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

/**
 * Converts rows between their local and their server form. The app's `codec.ts` seals and opens them
 */
export interface SyncCodec {
  encode: typeof encode
  decodeAll: typeof decodeAll
}

/**
 * What the hooks call on the engine
 */
export type HookedEngine = Pick<
  SyncEngine,
  'status' | 'keysChanged' | 'receive' | 'track' | 'fail'
>

/**
 * App rules the engine runs at set points, such as unwrapping the keys of the grants, or what a dropped grant means for its wallet. `walletRules.ts` implements them
 */
export interface SyncHooks {
  /**
   * Called on start, before the unopened rows are retried. Unwraps the stored grants, since the server never delivers them again
   *
   * @returns Live queries still subscribing, to unsubscribe when the engine stops
   */
  start(
    userId: string,
    engine: HookedEngine,
  ): Promise<Promise<{ unsubscribe: () => Promise<void> }>[]>
  stop(): void
  /**
   * Called once rows from the server are stored
   */
  applied(userId: string, table: ClientSyncTable, rows: Row[]): Promise<void>
  /**
   * Called once rows the server refused for good are deleted. The connection then stores the server's version of them
   */
  discarded(userId: string, table: ClientSyncTable, rows: Row[]): Promise<void>
  /**
   * Get the wallets whose rows we can't seal yet. Their stream opens before their claim is uploaded, and none of their rows uploads
   */
  unsealable(): string[]
  /**
   * Called when the server no longer has `walletId`
   */
  gone(userId: string, walletId: string): Promise<void>
  /**
   * Called once the user's stream completed its initial sync
   */
  userLive(userId: string): Promise<void>
}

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
  codec: SyncCodec
  hooks: SyncHooks
  /**
   * `GET /api/wallets`, to read the rotation flag of a wallet the server refused for a rotation lock
   */
  findWallets: (ids: string[]) => Promise<Row[]>
  /**
   * Returns true if the session is still valid. Asked over HTTP after a stream closed without an error
   *
   * A WebSocket refused at the upgrade gives no status code, so an ended session looks like a network failure
   */
  probeSession: () => Promise<boolean>
  /**
   * Returns true to keep every wallet the user can open fully downloaded. Read on every start
   */
  keepEveryWallet: () => boolean
  /**
   * True to open the user's stream. That stream carries the grants, and the grants decide which wallets we can open
   *
   * An API key has no user stream. It reaches a fixed set of wallets, and its hooks hold their keys before `start` returns
   */
  userStream: boolean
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
export const DEFAULT_RETRY_DELAY = Duration.fromObject({
  seconds: 1,
}).toMillis()
/**
 * Maximum reconnection delay in ms
 */
const MAX_RETRY_DELAY = Duration.fromObject({ seconds: 30 }).toMillis()
/**
 * Delay in ms after which we try a wallet another session rotates again, even if its flag says the rotation still runs. Covers a flag we failed to read
 */
const LOCK_HOLD_DURATION = Duration.fromObject({ minutes: 5 }).toMillis()
/**
 * Duration in ms after which a stream reconnects without delay when it drops
 */
const STABLE_AFTER = Duration.fromObject({ seconds: 30 }).toMillis()
/**
 * Rows per uploaded batch
 */
// bounds the size of one WebSocket message. The server splits a batch into statements small enough for one NOTIFY each
const UPLOAD_BATCH_SIZE = 200
/**
 * Default timeout in ms of `settle`
 */
const SETTLE_TIMEOUT = Duration.fromObject({ seconds: 30 }).toMillis()

/**
 * Get the delay in ms before retrying after `attempts` failures in a row
 *
 * @param base First delay in ms, doubled on every failure
 */
export function backoff(attempts: number, base: number): number {
  if (attempts === 0) {
    return 0
  }
  return (
    Math.min(MAX_RETRY_DELAY, base * 2 ** (attempts - 1)) *
    (0.5 + Math.random() / 2)
  )
}

// plain SQL, because the live query system needs it
/**
 * Returns true if `a` and `b` hold the same items, in any order
 */
function sameItems(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item))
}

const QUEUED_QUERY =
  'SELECT table_name, count(*)::int AS count FROM wallet.sync_outbox GROUP BY table_name'
// every wallet the user holds or issued a grant on
const EVERY_WALLET_QUERY =
  'SELECT DISTINCT wallet_id FROM wallet.wallet_grants WHERE NOT deleted'
const ROTATIONS_QUERY =
  'SELECT wallet_id, lease_id FROM wallet.wallet_rotations WHERE lease_id IS NOT NULL'

/**
 * Syncs the local database with the server. The app only writes to PGlite and says which wallets it shows
 *
 * Downloads: one stream per domain carries every table of it. The user's stream is always open, and we open the stream of every demanded wallet. Each table resumes from its own cursor
 *
 * Keys: the hooks unwrap the grants, then call `keysChanged` with the wallets whose grants they checked. Rows that can't be opened are stored apart and retried on every key change. We open and store received rows one batch at a time, so a key installed meanwhile can't leave a row unopened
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
       * True once the user's stream is live. A grant whose issuer still isn't a known user needs verification
       */
      grantIssuers: false,
    },
    /**
     * True if the server ended the session, such as after a logout or a password change on another device. Nothing reconnects until the engine starts again
     */
    sessionEnded: false,
    /**
     * True if the server refused an upload because the account has no active subscription. Downloads go on, and nothing uploads until `resumeAccount` is called
     */
    accountInactive: false,
    /**
     * True if the server refused to sync the account at all, because its grace period ended and support doesn't let it read. Every stream stays closed until `resumeDownloads` or `resumeAccount` is called. Implies `accountInactive`
     */
    accountSuspended: false,
    /**
     * The owner of each domain whose uploads the server refused because that owner's storage is full. Downloads go on, and nothing uploads to these domains until the engine starts again
     */
    storageFull: {} as Record<string, string>,
    /**
     * True once the engine hit an error that only a bug explains, such as a row it can't seal. Stays true until the engine starts again
     */
    failed: false,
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
     * Tables whose first download finished on this device, as `${table}:${domainId}`
     */
    caughtUp: [] as string[],
    /**
     * Domains whose stream the server refused before it went live. They reopen only when the grants change
     */
    refused: [] as string[],
    /**
     * Domains whose stream can't open for now. Either the stream waits out a reconnection backoff, or it is a new wallet whose grant can't upload yet
     */
    stalled: [] as string[],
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
  /**
   * Wallets each source shows, such as the router
   */
  private demands = new Map<string, string[]>()
  /**
   * Demo wallets, read on every pass. They stay on this device, so they need no stream and count as caught up
   */
  private demos: string[] = []
  /**
   * Stream of each domain, by domain id
   */
  private connections = new Map<string, Connection>()
  /**
   * When each domain's stream may reconnect
   *
   * The backoff grows with `attempts`, except that a first failure where the server sent nothing is retried at once. Going live keeps it, so a stream the server ends after every reconnection still backs off. It resets once a stream stays open for `STABLE_AFTER`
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
   * Wallets whose stream waits until the user's own grant is uploaded. Updated by each pass
   */
  private unclaimed: string[] = []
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
   * The next batch of each domain, read and sealed while the server holds the previous one, with what sealing it depended on
   */
  private nextBatches = new Map<
    string,
    Promise<
      | {
          connection: Connection
          prepared: PreparedBatch
          keys: number
          unsealable: string[]
          held: string[]
        }
      | undefined
    >
  >()
  /**
   * True while a session probe is in flight
   */
  private probing = false
  private unsubscribe?: () => Promise<void>
  /**
   * The last batch of received rows being opened and stored. See `exclusive`
   */
  private storing: Promise<unknown> = Promise.resolve()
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
    this.status.failed = false
    // a table downloaded in an earlier session shows its rows while its stream catches up
    this.status.caughtUp = await this.store.caughtUpStreams()
    this.status.sessionEnded = false
    this.status.accountInactive = false
    this.status.accountSuspended = false
    // support may have raised the limit since
    this.status.storageFull = {}
    // the leader the hooks' live queries subscribe on
    const leader = this.deps.leader?.()
    const hooked = await this.deps.hooks.start(userId, this)
    if (this.userId === userId) {
      await this.retryUndecoded()
      // the worker answers in order, so the streams read their cursors before the live queries below are set up
      await this.reconcile()
    }
    // called with the current rows first, then on every change
    const queries = await Promise.allSettled([
      ...hooked,
      this.deps.pg().live.query<{
        table_name: string
        count: number
      }>(QUEUED_QUERY, [], (results) => this.onQueued(results.rows)),
      ...(this.deps.keepEveryWallet()
        ? [
            this.deps
              .pg()
              .live.query<{ wallet_id: string }>(
                EVERY_WALLET_QUERY,
                [],
                (results) =>
                  this.onOffline(
                    results.rows.map((wallet) => wallet.wallet_id),
                  ),
              ),
          ]
        : []),
      this.deps.pg().live.query<{
        wallet_id: string
        lease_id: string
      }>(ROTATIONS_QUERY, [], (results) => this.onRotations(results.rows)),
    ])
    const watched = queries.flatMap((query) =>
      query.status === 'fulfilled' ? [query.value] : [],
    )
    // the live queries die with their connection, so there is nothing to unsubscribe once it is closed
    const connection = this.deps.pg()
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
    // a query that failed to subscribe must not leave the others behind
    const failed = queries.find((query) => query.status === 'rejected')
    if (failed) {
      await unsubscribe().catch(console.error)
      throw failed.reason
    }
    if (this.userId !== userId) {
      await unsubscribe()
      return
    }
    this.unsubscribe = unsubscribe
  }

  /**
   * Log an error that only a bug explains, and show the user that sync failed until the engine starts again
   */
  fail(message: string, err: unknown) {
    console.error(message, err)
    this.status.failed = true
  }

  /**
   * Download and upload again after the account became active again, such as after a payment
   */
  resumeAccount() {
    this.status.accountInactive = false
    this.status.accountSuspended = false
    this.schedule()
  }

  /**
   * Download again after support let a suspended account read. Uploads wait for `resumeAccount`
   */
  resumeDownloads() {
    this.status.accountSuspended = false
    this.schedule()
  }

  /**
   * Stop, and keep the synced data on this device
   */
  async stop() {
    this.userId = null
    this.status.syncing = null
    this.status.rotations = {}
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
    this.unclaimed = []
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
    // after unsubscribing the hooks' live queries, so they can't fill the hooks' lists again
    this.deps.hooks.stop()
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
   * Store rows in the server's form, received for `domainId`, and move `cursor` past them. Rows that can't be opened yet are stored apart, and opened once the keys change
   */
  async receive(
    table: ClientSyncTable,
    wire: Row[],
    domainId: string,
    cursor?: SyncCursor,
  ) {
    if (table === syncTables.wallets) {
      // we read the flag from the wire form, so a wallet we can't open still reports its flag
      await this.store.saveRotationFlags(wire)
    }
    const rows = await this.exclusive(async () => {
      const { rows, undecoded } = await this.deps.codec.decodeAll(
        table,
        wire,
        domainId,
      )
      await this.store.applyRemote(
        table,
        rows,
        cursor,
        undecoded,
        table.domainType === 'wallet' ? domainId : undefined,
      )
      return rows
    })
    await this.onApplied(table, rows)
  }

  /**
   * Retry the refused streams, the held uploads and the unopened rows. New keys may open them
   *
   * @param walletIds Wallets whose grants were unwrapped again, whether their key changed or not
   */
  async keysChanged(walletIds: string[]) {
    if (!this.userId) {
      return
    }
    this.status.refused = []
    // a changed grant may end the access to the wallet
    for (const walletId of walletIds) {
      this.releaseUploads(walletId)
    }
    await this.retryUndecoded()
    this.schedule()
  }

  /**
   * Run `work` once the previous work settled. We open and store received rows through it, so a key installed between opening and storing can't leave a row unopened until the next change
   */
  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const run = this.storing.then(work)
    // the next run waits for this one even if it fails
    this.storing = run.catch(() => {})
    return run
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
   * A table stays caught up after its first initial sync on this device, even when its stream reconnects or the app starts again. A table whose stream is refused, stalled or held counts as caught up. Also false while offline, not syncing or suspended
   *
   * @param walletIds Wallets to check for wallet tables
   */
  catchingUp(tables: SyncTableName[], walletIds: string[] = []): boolean {
    // every stream is still to come
    if (this.status.starting) {
      return true
    }
    const userId = this.status.syncing
    if (
      !userId ||
      !this.status.online ||
      this.status.sessionEnded ||
      this.status.accountSuspended
    ) {
      return false
    }
    return tables.some((name) => {
      const table = syncTables[name]
      const domains = table.domainType === 'user' ? [userId] : walletIds
      return domains.some(
        (domainId) =>
          !this.status.caughtUp.includes(cursorKey(table, domainId)) &&
          !this.status.refused.includes(domainId) &&
          !this.status.stalled.includes(domainId) &&
          !this.held(domainId) &&
          !this.demos.includes(domainId),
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
    if (this.status.accountSuspended) {
      throw new Error('The account is suspended')
    }
    for (const name of tables) {
      const table = syncTables[name]
      for (const domainId of table.domainType === 'user'
        ? [userId]
        : walletIds.filter((id) => !this.demos.includes(id))) {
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
        // the rows of other wallets on the user's stream don't hold these wallets back
        const within = table.domainType === 'user' ? walletIds : []
        if (
          (await this.store.queuedRows(table, domainId, 1, within)).length > 0
        ) {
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
   * Download the known users and import templates again, including deleted ones a first sync leaves out. A password change seals them all again (docs/security-whitepaper.md, Section 7.4)
   *
   * @throws Error if the engine isn't running
   */
  async resyncUserRows() {
    const userId = this.userId
    if (!userId) {
      throw new Error('Not syncing')
    }
    await this.downloadAgain(userId, [
      'known_users',
      'import_templates',
      'seen_tips',
    ])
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
   * Update `status.working`, `status.busy`, `status.offline` and `status.stalled`, and resolve `idle` when there is no work left
   */
  private updateBusy() {
    const now = Date.now()
    const backingOff = [...this.retries]
      .filter(([, retry]) => retry.at > now)
      .map(([domainId]) => domainId)
    const stalled = [...backingOff, ...this.grantWaiters(backingOff, now)]
    // a new array would rerun every list's loading check
    if (stalled.join() !== this.status.stalled.join()) {
      this.status.stalled = stalled
    }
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
      this.status.syncing !== null &&
      !this.status.sessionEnded &&
      !this.status.accountSuspended
    // a stream in backoff has no connection, so a connection that isn't live waits for its initial sync
    this.status.busy =
      this.status.starting ||
      (expectsServer &&
        this.status.online &&
        (working ||
          [...this.connections.values()].some((c) => c.status !== 'live')))
    // a held wallet has no entry, since waiting out another session's rotation is not offline
    this.status.offline =
      expectsServer && (!this.status.online || backingOff.length > 0)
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
   * Get the new wallets whose grant can't upload, because uploads on the user's stream are blocked
   *
   * @param backingOff Domains whose stream waits out a reconnection backoff
   */
  private grantWaiters(backingOff: string[], now: number): string[] {
    const userId = this.userId
    const stuck =
      userId !== null &&
      (this.status.accountInactive ||
        userId in this.status.storageFull ||
        backingOff.includes(userId) ||
        (this.uploadHolds.get(userId)?.at ?? 0) > now)
    return stuck ? this.unclaimed : []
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
  track<T>(work: Promise<T>): Promise<T> {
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
    let queued = new Map<string, DomainType>()
    let wanted = new Map<string, DomainType>()
    if (userId && this.status.online && !this.status.accountSuspended) {
      queued = await this.queuedDomains(userId)
      wanted = await this.wanted(userId, queued)
    }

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

    // a wallet's stream needs the user's own grant on the server. a wallet whose rows we can't seal yet still downloads
    const unsealable = this.deps.hooks.unsealable()
    const unclaimed = userId
      ? (
          await this.store.queuedWallets(syncTables.wallet_grants_held, userId)
        ).filter((id) => !unsealable.includes(id))
      : []
    this.unclaimed = unclaimed
    for (const [domainId, domainType] of wanted) {
      if (domainType === 'wallet' && unclaimed.includes(domainId)) {
        continue
      }
      this.connect(domainType, domainId)
    }
    for (const domainId of queued.keys()) {
      if (this.connections.has(domainId)) {
        this.startUpload(domainId)
      }
    }

    this.updateLive()
    this.wakeForNextChange()
  }

  /**
   * Get the domains with rows waiting in the outbox, with their domain type
   */
  private async queuedDomains(
    userId: string,
  ): Promise<Map<string, DomainType>> {
    const hasRows = (table: ClientSyncTable) => this.queued.get(table.sqlName)
    const domains = new Map<string, DomainType>()
    if (this.deps.userStream && tablesOf('user').some(hasRows)) {
      domains.set(userId, 'user')
    }
    for (const table of tablesOf('wallet').filter(hasRows)) {
      for (const walletId of await this.store.queuedDomains(table)) {
        domains.set(walletId, 'wallet')
      }
    }
    return domains
  }

  /**
   * Get the domains to open a stream for, with their domain type
   *
   * @param queued The domains with rows waiting in the outbox. Local writes upload whatever page is shown
   */
  private async wanted(
    userId: string,
    queued: Map<string, DomainType>,
  ): Promise<Map<string, DomainType>> {
    // its grants decide which wallets we can open
    const wanted = new Map<string, DomainType>(
      this.deps.userStream ? [[userId, 'user']] : [],
    )
    for (const walletIds of this.demands.values()) {
      for (const walletId of walletIds) {
        wanted.set(walletId, 'wallet')
      }
    }
    for (const [domainId, domainType] of queued) {
      wanted.set(domainId, domainType)
    }
    this.demos = await this.store.demoWallets()
    for (const walletId of this.demos) {
      wanted.delete(walletId)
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
      encode: this.deps.codec.encode,
      receive: (table, wire, domainId, cursor) =>
        this.receive(table, wire, domainId, cursor),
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
    if (code === 'failed_precondition') {
      this.status.accountInactive = true
      if (connection.error?.detail === ACCOUNT_SUSPENDED) {
        this.status.accountSuspended = true
        // the pass closes the other streams
        this.schedule()
        return
      }
      // the stream reconnects below, so downloads go on
    }
    if (code === 'resource_exhausted') {
      this.status.storageFull = {
        ...this.status.storageFull,
        [domainId]: connection.error?.detail ?? '',
      }
    }
    if (code === undefined && !connection.wasLive) {
      // closed without an error, like a refused WebSocket upgrade. only HTTP tells an ended session from a network failure
      void this.track(this.probeSession())
    }
    const wallet = connection.domainType === 'wallet'
    const leaseId = connection.error?.detail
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
      // Encore 1's gateway closes some streams right after opening them, and the next one usually works. fixed in Encore 2.0.3, see https://github.com/cloudflare/pingora/issues/946
      const retryAtOnce = attempts === 1 && !connection.answered
      const delay = retryAtOnce
        ? 0
        : backoff(attempts, this.deps.retryDelay ?? DEFAULT_RETRY_DELAY)
      this.retries.set(domainId, { attempts, at: Date.now() + delay })
    }
    this.schedule()
  }

  /**
   * Handle a wallet the server no longer has, such as one deleted while offline
   */
  private async walletGone(walletId: string) {
    const userId = this.userId
    if (!userId) {
      return
    }
    try {
      await this.deps.hooks.gone(userId, walletId)
    } catch (err) {
      this.fail(`Failed to drop the grant on gone wallet ${walletId}`, err)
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
          this.nextBatches.delete(domainId)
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
      this.status.accountInactive ||
      domainId in this.status.storageFull ||
      (this.uploadHolds.get(domainId)?.at ?? 0) > Date.now()
    ) {
      return false
    }
    // a wallet waiting for issuer verification has no key, or an outdated one
    const unsealable = this.deps.hooks.unsealable()
    if (
      connection.domainType === 'wallet' &&
      (!this.grantIssuersComplete() || unsealable.includes(domainId))
    ) {
      return false
    }
    const heldWallets = [...this.lockHolds.keys()].filter((id) => this.held(id))
    const next = await this.nextBatches.get(domainId)
    this.nextBatches.delete(domainId)

    let segments: Segment[]
    let refused: sync.RefusedRow[]
    try {
      let prepared: PreparedBatch
      // sealed under the keys and for the wallets that would seal it now
      if (
        next?.connection === connection &&
        next.keys === keyringChanges() &&
        sameItems(next.unsealable, unsealable) &&
        sameItems(next.held, heldWallets)
      ) {
        prepared = next.prepared
      } else {
        const queued = await this.store.queuedBatch(
          connection.tables,
          domainId,
          UPLOAD_BATCH_SIZE,
          { unsealable, held: heldWallets },
        )
        if (queued.length === 0) {
          return false
        }
        prepared = await connection.prepare(queued)
      }
      segments = prepared.segments
      const acked = connection.upload(prepared)
      this.nextBatches.set(
        domainId,
        this.prepareNext(connection, prepared, {
          unsealable,
          held: heldWallets,
        }),
      )
      refused = await acked
    } catch (err) {
      // the batch stays queued. `onClosed` reconnects a closed stream
      if (!(err instanceof StreamClosedError)) {
        // any other error blocks every upload of this stream
        this.fail(`Failed to upload the rows of stream ${domainId}`, err)
      }
      return false
    }

    if (refused.length > 0) {
      // the refusals change what the next batch holds
      this.nextBatches.delete(domainId)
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
          refusal(row)!.error.detail &&
          !row.deleted,
      )
      for (const row of unavailable) {
        for (const walletId of this.walletsOf(connection, table, [row])) {
          locked.set(walletId, refusal(row)!.error.detail!)
        }
      }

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
   * Read and seal the batch after `previous`, while the server holds `previous`. Undefined if the outbox holds nothing more, or if sealing failed
   */
  private async prepareNext(
    connection: Connection,
    previous: PreparedBatch,
    { unsealable, held }: { unsealable: string[]; held: string[] },
  ) {
    const keys = keyringChanges()
    try {
      const queued = await this.store.queuedBatch(
        connection.tables,
        connection.domainId,
        UPLOAD_BATCH_SIZE,
        { unsealable, held, after: previous.segments },
      )
      if (queued.length === 0) {
        return undefined
      }
      const prepared = await connection.prepare(queued)
      return { connection, prepared, keys, unsealable, held }
    } catch {
      // the next batch is read and sealed again
      return undefined
    }
  }

  /**
   * Report rows the server refused for good
   *
   * The connection deleted the rows, then stores the server's version of them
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
    if (this.userId) {
      await this.deps.hooks.discarded(this.userId, table, rows)
    }
  }

  private async onApplied(table: ClientSyncTable, rows: Row[]) {
    if (rows.length > 0 && this.userId) {
      await this.deps.hooks.applied(this.userId, table, rows)
    }
  }

  /**
   * Returns true if the user's stream completed its initial sync, so we know every grant and the peers who issued them. Without a user stream, the hooks held every key once `start` returned
   */
  private grantIssuersComplete(): boolean {
    return (
      !!this.userId &&
      (!this.deps.userStream ||
        this.connections.get(this.userId)?.status === 'live')
    )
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
      void this.track(this.deps.hooks.userLive(connection.domainId))
      // uploads sealed under a domain key were waiting for this
      this.schedule()
    }
  }

  /**
   * Retry opening the unopened rows, and store those that open now
   */
  private async retryUndecoded() {
    const opened = await this.exclusive(async () => {
      const groups = new Map<string, SyncUndecoded[]>()
      for (const entry of await this.store.undecoded()) {
        const key = `${entry.table}:${entry.domain}`
        groups.set(key, [...(groups.get(key) ?? []), entry])
      }
      const opened: { table: ClientSyncTable; rows: Row[] }[] = []
      for (const entries of groups.values()) {
        const { table: name, domain } = entries[0]!
        const table = syncTables[name as SyncTableName]
        if (!table) {
          continue
        }
        const { rows } = await this.deps.codec.decodeAll(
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
          opened.push({ table, rows })
        }
      }
      return opened
    })
    for (const { table, rows } of opened) {
      await this.onApplied(table, rows)
    }
  }

  /**
   * Keep the streams of every wallet open, so their local copy is complete if access is lost
   */
  private onOffline(walletIds: string[]) {
    this.setDemand('offline', walletIds)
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
    const pending = rows.reduce((sum, r) => sum + r.count, 0)
    // PGlite runs no autovacuum, and every boot loads the space uploaded changes left behind
    if (this.status.pending > 0 && pending === 0) {
      this.track(this.deps.pg().query('VACUUM wallet.sync_outbox')).catch(
        (err) => console.error('Failed to vacuum the outbox', err),
      )
    }
    this.status.pending = pending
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
