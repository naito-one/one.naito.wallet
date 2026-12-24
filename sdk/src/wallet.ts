import { PGlite } from '@electric-sql/pglite'
import { live, type PGliteWithLive } from '@electric-sql/pglite/live'
import { drizzle } from 'drizzle-orm/pglite'
import { Duration } from 'luxon'
import { computed, reactive, watch } from 'vue'
import usePing from '~/composables/usePing'
import { migrate } from '~/db/migrate'
import * as schema from '~/db/schema'
import type { AccessLevel } from '~/lib/crypto/grant'
import { deriveApiKeySecrets, unwrapForApiKey } from '~/lib/crypto/apiKey'
import { clearDomainKeys, setDomainKey } from '~/lib/keyring'
import * as codec from '~/sync/codec'
import { cursorKey, type OpenStream } from '~/sync/connection'
import { SyncEngine } from '~/sync/engine'
import { WALLET_TABLES, syncTables, tablesOf } from '~/sync/registry'
import { createLocalStore, type LocalDb } from '~/sync/store'
import { fromBase64, toBase64 } from '~/utils'
import Client, { APIError, ErrCode, type apiKeys } from './client'

/**
 * The server of naito Wallet, used when `server` is left out
 */
export const DEFAULT_SERVER = 'https://wallet.naito.one'

/**
 * How often we ask the server again which wallets the key reaches, in ms
 */
const REFRESH_INTERVAL = Duration.fromObject({ minutes: 5 }).toMillis()

/**
 * Where each synced table of each wallet stands, keyed by `${table}:${walletId}`, as the server's ISO 8601 time of the last change received
 */
export type Cursors = Record<string, string>

/**
 * What the SDK downloads
 *
 * - `'replica'`: every row of every wallet the key reaches, then every change. The default
 * - `{ since: cursors }`: only the rows changed after `cursors`, which `Wallet.cursors` returned in an earlier run, then every change. For a program that only reacts to new rows. A write that needs a row not downloaded, such as a record whose account changed before `cursors`, fails. Can't be combined with `pg`, whose cursors already say where the last run stopped
 */
export type SyncMode = 'replica' | { since: Cursors }

export interface WalletOptions {
  /**
   * The API key, `nt1_…`, that the user created in the app under Share, API keys
   */
  apiKey: string
  /**
   * Origin of the server, such as `https://wallet.example.com` for a self-hosted one
   *
   * @default 'https://wallet.naito.one'
   */
  server?: string
  /**
   * A PGlite database of the program's own, created with the `live` extension. The SDK keeps its tables in its `wallet` schema, and leaves every other schema alone. Kept open on `close`
   *
   * Left out, the SDK uses an in-memory database, so no plaintext reaches the disk
   */
  pg?: PGlite
  /**
   * @default 'replica'
   */
  mode?: SyncMode
}

/**
 * What the sync engine reports, as of the moment it is read
 */
export interface WalletStatus {
  /**
   * Local rows waiting to upload
   */
  pending: number
  /**
   * False while the SDK can't reach the server
   */
  online: boolean
  /**
   * Wallets whose stream finished its first download and receives every change
   */
  liveStreams: number
  /**
   * Wallets uploading rows right now
   */
  uploading: string[]
  /**
   * Wallets whose stream waits to reconnect after a failure
   */
  stalled: string[]
  /**
   * Wallets the server refused to sync
   */
  refused: string[]
  /**
   * Wallets whose uploads the server refused because their owner's storage is full, with that owner's user id. Downloads go on
   */
  storageFull: Record<string, string>
  /**
   * True while the account has no active subscription. Downloads go on and nothing uploads
   */
  accountInactive: boolean
  /**
   * True while the account may not even download, after its grace period ended
   */
  accountSuspended: boolean
  /**
   * True once the server refused the key, after it was deleted. Nothing syncs until a new wallet is opened with another key
   */
  sessionEnded: boolean
  /**
   * True while the server refuses rows dated by this machine's clock as too far ahead of its own. Those rows upload once the clock is set right
   */
  clockAhead: boolean
  /**
   * Wallets the key reached when opened and doesn't anymore: the user deleted the key's access, left the wallet, or the owner rotated its key without giving the key a copy. Their rows stay in the database, and writes to them never upload
   */
  lost: string[]
}

/**
 * The wallets an API key reaches, synced into a local database
 */
export interface Wallet {
  /**
   * Drizzle database over the app's plaintext tables. Query it like any Drizzle database, and write through the app's functions inside `db.transaction`, so every row a change needs is written together
   *
   * Every write queues its rows to upload in the background
   */
  readonly db: LocalDb
  /**
   * The app's tables, for queries. The same as the package's `schema` export
   */
  readonly schema: typeof schema
  /**
   * The user who created the key. Rows such as debts and grants name users by id
   */
  readonly userId: string
  /**
   * Access level of the key on each wallet it reaches, by wallet id, as of the last time we asked the server. The server refuses a write to a wallet the key only reads, and the SDK then drops the row
   */
  readonly access: Readonly<Record<string, AccessLevel>>
  /**
   * What the sync engine reports. Reactive: read inside `onStatus` to follow changes
   */
  readonly status: Readonly<WalletStatus>
  /**
   * Wait until every wallet the key reaches has downloaded every table and uploaded every queued row. A lost wallet doesn't count
   *
   * @param options `timeout` in ms, 30 s by default
   * @throws Error on timeout, listing the tables still downloading or uploading. Also if the account is suspended, or if the machine's clock is too far ahead
   */
  synced(options?: { timeout?: number }): Promise<void>
  /**
   * Resolves once the sync engine has no work left that doesn't wait for the server
   */
  idle(): Promise<void>
  /**
   * Get where each table of each wallet stands, to pass as `{ since: cursors }` in a later run
   */
  cursors(): Promise<Cursors>
  /**
   * Call `listener` whenever `status` changes
   *
   * @returns A function that stops calling it
   */
  onStatus(listener: (status: WalletStatus) => void): () => void
  /**
   * Stop syncing, and forget the wallets' keys. Closes the in-memory database, but not a database passed as `pg`. Rows still waiting to upload stay in a database passed as `pg`, and upload on the next run
   */
  close(): Promise<void>
}

/**
 * What the SDK asks of the server. Tests pass a fake
 */
export interface KeyApi {
  current(): Promise<apiKeys.CurrentResponse>
  open: OpenStream
  /**
   * First reconnection delay in ms
   */
  retryDelay?: number
}

// the app's code reads domain keys from one keyring per process, so only one wallet can be open
let opened = false

/**
 * Open the wallets `apiKey` reaches, and keep them in sync until `close`
 *
 * Downloads and uploads run in the background. Call `synced` to wait for a complete copy
 *
 * @throws Error if `apiKey` isn't an API key, the server refused it, or another wallet is open in this process
 */
export async function openWallet(options: WalletOptions): Promise<Wallet> {
  const { K_API } = deriveApiKeySecrets(options.apiKey)
  const client = new Client(options.server ?? DEFAULT_SERVER, {
    auth: { authorization: `Bearer ${toBase64(K_API)}` },
  })
  return openWalletWith(options, {
    current: () => client.apiKeys.current(),
    async open(handshake) {
      const stream = await client.sync.syncStream(handshake)
      usePing(stream.socket.ws).catch(console.error)
      return stream
    },
  })
}

/**
 * Open the wallets `options.apiKey` reaches through `api`. See `openWallet`
 */
export async function openWalletWith(
  options: WalletOptions,
  api: KeyApi,
): Promise<Wallet> {
  const { K_wrap } = deriveApiKeySecrets(options.apiKey)
  if (opened) {
    throw new Error(
      'A wallet is already open in this process. Close it before opening another',
    )
  }
  if (options.pg && options.mode && options.mode !== 'replica') {
    throw new Error(
      "`mode: { since }` can't be combined with `pg`, which resumes from where its last run stopped",
    )
  }
  opened = true
  let pg: PGliteWithLive | undefined
  try {
    pg = (options.pg ??
      (await PGlite.create({
        extensions: { live },
      }))) as unknown as PGliteWithLive
    if (!pg.live) {
      throw new Error('`pg` needs the `live` extension of PGlite')
    }
    return await connect(pg, options, api, K_wrap)
  } catch (err) {
    clearDomainKeys()
    if (pg && !options.pg) {
      await pg.close()
    }
    opened = false
    throw err
  }
}

async function connect(
  pg: PGliteWithLive,
  options: WalletOptions,
  api: KeyApi,
  K_wrap: Uint8Array,
): Promise<Wallet> {
  const db = drizzle(pg as unknown as PGlite, { schema })
  await migrate(db)
  const store = createLocalStore(db)
  const mode = options.mode ?? 'replica'
  if (mode !== 'replica') {
    await store.moveCursors(
      Object.entries(mode.since).map(([stream, syncedAt]) => ({
        stream,
        syncedAt: new Date(syncedAt),
        caughtUp: true,
      })),
    )
  }

  const first = await api.current()
  const userId = first.userId
  const reached = new Set(first.wallets.map((wallet) => wallet.walletId))
  const access: Record<string, AccessLevel> = {}
  const lost = reactive(new Set<string>())

  /**
   * Store the wallets' rows and the key's access levels, and mark the wallets the key no longer reaches as lost
   *
   * We never look for new copies of the domain keys. A rotation deletes the key's copy instead of replacing it (security whitepaper, Section 8.4)
   */
  async function receive(answer: apiKeys.CurrentResponse) {
    const now = new Set(answer.wallets.map((wallet) => wallet.walletId))
    for (const { walletId, accessLevel } of answer.wallets) {
      access[walletId] = accessLevel
    }
    for (const walletId of reached) {
      if (!now.has(walletId)) {
        lost.add(walletId)
      }
    }
    // a key has no user stream, so we store the wallet rows ourselves
    await engine.receive(
      syncTables.wallets,
      answer.wallets.map((wallet) => wallet.wallet),
      userId,
    )
  }

  async function findWallets(ids: string[]) {
    const answer = await api.current()
    return answer.wallets
      .map((wallet) => wallet.wallet)
      .filter((wallet) => ids.includes(wallet.id as string))
  }

  const engine: SyncEngine = new SyncEngine({
    db: () => db,
    pg: () => pg,
    open: api.open,
    codec,
    hooks: {
      async start() {
        for (const { walletId, encDomainKey } of first.wallets) {
          setDomainKey(
            walletId,
            unwrapForApiKey(
              K_wrap,
              fromBase64(encDomainKey),
              walletId,
              first.keyId,
            ),
          )
        }
        await receive(first)
        return []
      },
      stop() {},
      async applied() {},
      async discarded() {},
      unsealable: () => [],
      async gone(_, walletId) {
        lost.add(walletId)
      },
      async userLive() {},
    },
    findWallets,
    async probeSession() {
      try {
        await api.current()
        return true
      } catch (err) {
        return !(
          err instanceof APIError && err.code === ErrCode.Unauthenticated
        )
      }
    },
    keepEveryWallet: () => false,
    userStream: false,
    retryDelay: api.retryDelay,
  })

  let refreshing: Promise<void> | undefined
  /**
   * Ask the server again which wallets the key reaches, and for their rows. The write functions read a wallet's currency and rate from its row
   */
  function refresh(): Promise<void> {
    refreshing ??= (async () => {
      try {
        await receive(await api.current())
      } catch (err) {
        // the next refresh tries again. A deleted key shows as `sessionEnded`
        console.error('Failed to refresh the wallets of the API key', err)
      } finally {
        refreshing = undefined
      }
    })()
    return refreshing
  }

  try {
    await engine.start(userId)
  } catch (err) {
    await engine.stop()
    throw err
  }
  const demanded = computed(() =>
    [...reached].filter((walletId) => !lost.has(walletId)),
  )
  const stopDemand = watch(
    demanded,
    (walletIds) => engine.setDemand('sdk', walletIds),
    { immediate: true },
  )
  // a refused stream may mean the key lost the wallet
  const stopRefusals = watch(
    () => engine.status.refused.length,
    (count, before) => {
      if (count > before) {
        void engine.track(refresh())
      }
    },
  )
  const timer = setInterval(() => void refresh(), REFRESH_INTERVAL)
  // the timer alone mustn't keep a program running
  timer.unref?.()

  let closing: Promise<void> | undefined
  const status: WalletStatus = reactive({
    pending: computed(() => engine.status.pending),
    online: computed(() => engine.status.online && !engine.status.offline),
    liveStreams: computed(() => engine.status.liveStreams),
    uploading: computed(() => engine.status.uploading),
    stalled: computed(() => engine.status.stalled),
    refused: computed(() => engine.status.refused),
    storageFull: computed(() => engine.status.storageFull),
    accountInactive: computed(() => engine.status.accountInactive),
    accountSuspended: computed(() => engine.status.accountSuspended),
    sessionEnded: computed(() => engine.status.sessionEnded),
    clockAhead: computed(() => engine.status.clockAhead),
    lost: computed(() => [...lost]),
  }) as WalletStatus

  return {
    db,
    schema,
    userId,
    access,
    status,
    synced({ timeout } = {}) {
      return engine.settle(WALLET_TABLES, demanded.value, { timeout })
    },
    idle: () => engine.idle(),
    async cursors() {
      const walletTables = tablesOf('wallet')
      const streams = [...reached].flatMap((walletId) =>
        walletTables.map((table) => cursorKey(table, walletId)),
      )
      const cursors = await store.getCursors(streams)
      return Object.fromEntries(
        [...cursors].map(([stream, at]) => [stream, at.toISOString()]),
      )
    },
    onStatus(listener) {
      return watch(() => ({ ...status }), listener, { deep: true })
    },
    close() {
      // a second call must not clear the keys of a wallet opened since
      closing ??= (async () => {
        clearInterval(timer)
        stopDemand()
        stopRefusals()
        try {
          await refreshing
          await engine.stop()
          clearDomainKeys()
          if (!options.pg) {
            await pg.close()
          }
        } finally {
          opened = false
        }
      })()
      return closing
    },
  }
}
