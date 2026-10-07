import {
  closeDatabase,
  db,
  leaderEpoch,
  openDatabase,
  pg,
  whenDatabaseReady,
} from '~/db/database'
import { APIError, ErrCode } from '~/lib/client'
import {
  attachLocalData,
  authenticatedClient,
  checkSession,
  discardUntrusted,
  endRefusedSession,
  lockedSession,
  logout,
  onStorage,
  session,
  unloadLosesChanges,
  untrustedSession,
} from '~/lib/session'
import { claimLocalWallets } from '~/lib/wallet'
import { SyncEngine } from '~/sync/engine'
import type { SyncTableName } from '~/sync/registry'
import { KeyRotation } from '~/sync/rotation'
import usePing from '~/composables/usePing'

declare module '#app' {
  interface PageMeta {
    /**
     * Tables whose streams stay open while this page is shown. Wallet tables are opened for the route's `walletId` parameter
     */
    sync?: SyncTableName[]
  }
}

export default defineNuxtPlugin(async () => {
  const client = authenticatedClient()

  const engine = new SyncEngine({
    db: () => db,
    // read through, since reconnecting to the worker replaces it
    pg: () => pg,
    async open(handshake) {
      const stream = await client.sync.syncStream(handshake)
      usePing(stream.socket.ws).catch(console.error)
      return stream
    },
    async findWallets(ids) {
      return (await client.wallets.find({ ids })).rows
    },
    probeSession: checkSession,
  })

  const rotation = new KeyRotation({
    db: () => db,
    engine,
    async lock(walletId, takeOver) {
      try {
        await client.wallets.lockRotation(walletId, { takeOver })
        return true
      } catch (err) {
        if (
          err instanceof APIError &&
          err.code === ErrCode.FailedPrecondition
        ) {
          return false
        }
        throw err
      }
    },
    async unlock(walletId) {
      await client.wallets.unlockRotation(walletId)
    },
  })

  attachLocalData({
    pending: () => engine.status.pending,
    revoked: () => engine.status.revoked.length,
    clear: () => engine.clear(),
  })
  await discardUntrusted()

  // a session that survived a reload holds no keys to open a stream with, so this is the only thing that notices one the server has ended. not awaited, so an offline device still reaches its unlock modal
  if (lockedSession.value) {
    checkSession().catch((err) =>
      console.error('Failed to check whether the stored session is valid', err),
    )
  }

  // the server refusing a stream, or any request, is how a session learns its keys were replaced on another device
  watch(
    () => engine.status.sessionEnded,
    (ended) => {
      if (ended) {
        endRefusedSession().catch((err) =>
          console.error('Failed to end the session the server refused', err),
        )
      }
    },
  )

  async function startSyncing(userId: string) {
    // nothing is running yet, so the engine can't report this part itself
    engine.setStarting(true)
    try {
      // the engine subscribes live queries of its own, which need the connection rather than just the queries `db` defers until it has one
      await whenDatabaseReady()
      // wallets created without an account hold no key, so they are claimed before the engine has anything to upload
      await claimLocalWallets()
      await engine.start(userId)
      await rotation.resume()
    } finally {
      engine.setStarting(false)
    }
  }

  // the listener is added only while leaving would lose changes, since holding one otherwise keeps the page out of the bfcache
  let warnOnUnload: ((event: BeforeUnloadEvent) => void) | undefined
  watchEffect(() => {
    if (unloadLosesChanges()) {
      if (!warnOnUnload) {
        warnOnUnload = (event) => event.preventDefault()
        window.addEventListener('beforeunload', warnOnUnload)
      }
    } else if (warnOnUnload) {
      window.removeEventListener('beforeunload', warnOnUnload)
      warnOnUnload = undefined
    }
  })

  // another tab logging out or changing the password rewrites the stored session, which this tab follows in `onStorage`, and the watch on `session` below stops the engine
  window.addEventListener('storage', onStorage)

  // the tab holding the database going away leaves the engine's live queries registered in a database that no longer exists, and nothing else would notice: its queries keep working, against the new leader, while the subscriptions it needs to see a write are silently dead. `liveIncrementalQuery` follows `leaderEpoch` by itself
  watch(leaderEpoch, async () => {
    const value = session.value
    if (value) {
      await startSyncing(value.userId)
    }
  })

  window.addEventListener('pagehide', () => {
    if (untrustedSession()) {
      // the tab can go away before the logout finishes, so the next start logs out again
      void logout()
      return
    }
    // a frozen page must hold neither a socket nor the leader's lock: holding the lock would stall every other tab, and either one keeps this page out of the bfcache
    void engine.stop()
    void closeDatabase()
  })

  window.addEventListener('pageshow', async (event) => {
    // an ordinary load already opened the database and started the engine below
    if (!event.persisted) {
      return
    }
    await openDatabase()
    await discardUntrusted()
    const value = session.value
    if (value) {
      await startSyncing(value.userId)
    }
  })

  watch(
    session,
    async (value) => {
      if (value) {
        await startSyncing(value.userId)
      } else {
        await engine.stop()
      }
    },
    { immediate: true },
  )

  const router = useRouter()
  watch(
    () => router.currentRoute.value,
    (route) => {
      // nested routes each declare their own tables
      const tables = route.matched.flatMap((record) => record.meta.sync ?? [])
      const walletId = route.params.walletId
      engine.setDemand(
        'route',
        tables,
        typeof walletId === 'string' ? [walletId] : [],
      )
    },
    { immediate: true },
  )

  return { provide: { sync: engine, rotation } }
})
