import {
  closeDatabase,
  db,
  drainDatabase,
  leaderEpoch,
  openDatabase,
  pg,
  unflushed,
  whenDatabaseReady,
} from '~/db/database'
import { APIError, ErrCode } from '~/lib/client'
import { onStorage as onPreferencesStorage } from '~/lib/preferences'
import {
  attachLocalData,
  authenticatedClient,
  checkSession,
  discardUntrusted,
  endRefusedSession,
  leavingBlocked,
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
    leader: () => leaderEpoch.value,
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
    unflushed: () => unflushed.value,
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

  // the listener is added only while leaving would lose changes, so the browser asks nothing of a user who has nothing to lose. Holding one costs no back/forward cache: a page with a `beforeunload` listener is still restored
  let warnOnUnload: ((event: BeforeUnloadEvent) => void) | undefined
  watchEffect(() => {
    if (unloadLosesChanges()) {
      if (!warnOnUnload) {
        warnOnUnload = (event) => {
          event.preventDefault()
          // the dialog is the page's last stretch of time, and the worker goes on writing while it is up, so this is what gets the data down. It also starts a round again where the last one gave up, which is the state the user is warned about most sharply and the one where nothing would otherwise be running
          drainDatabase().catch((err) =>
            console.error('Failed to write the local database to disk', err),
          )
          // the browser's own dialog says nothing about what is at stake, and the page is still here to explain it if the user stays
          leavingBlocked.value += 1
        }
        window.addEventListener('beforeunload', warnOnUnload)
      }
    } else if (warnOnUnload) {
      window.removeEventListener('beforeunload', warnOnUnload)
      warnOnUnload = undefined
    }
  })

  // the moment a tab is put aside is the last one with time to spare: `pagehide` runs about two milliseconds before the page is frozen, and on a page that is going away it runs before `visibilitychange` as well
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      drainDatabase().catch((err) =>
        console.error('Failed to write the local database to disk', err),
      )
    }
  })

  // another tab logging out or changing the password rewrites the stored session, which this tab follows in `onStorage`, and the watch on `session` below stops the engine
  window.addEventListener('storage', onStorage)

  // the device's settings are shared by every tab on it, so a change in one is the answer in all of them
  window.addEventListener('storage', onPreferencesStorage)

  // the tab holding the database going away leaves the engine's live queries registered in a database that no longer exists, and nothing else would notice: its queries keep working, against the new leader, while the subscriptions it needs to see a write are silently dead. `liveIncrementalQuery` follows `leaderEpoch` by itself
  watch(leaderEpoch, () => {
    const value = session.value
    if (!value) {
      return
    }
    startSyncing(value.userId).catch((err) =>
      console.error('Failed to start syncing against the new leader', err),
    )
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
