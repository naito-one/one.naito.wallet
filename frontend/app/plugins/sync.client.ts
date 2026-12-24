import { eq } from 'drizzle-orm'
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
import * as schema from '~/db/schema'
import { APIError, ErrCode } from '~/lib/client'
import { onStorage as onPreferencesStorage } from '~/lib/preferences'
import {
  forgetSyncReminder,
  onStorage as onSyncReminderStorage,
  recordFirstData,
} from '~/lib/syncReminder'
import {
  attachLocalData,
  authenticatedClient,
  checkSession,
  discardUntrusted,
  endRefusedSession,
  leavingBlocked,
  lockedSession,
  loggedOut,
  logout,
  onStorage,
  session,
  unloadLosesChanges,
  untrustedSession,
} from '~/lib/session'
import {
  followSubscription,
  refreshSubscription,
  subscription,
} from '~/lib/subscription'
import { record } from '~/lib/debugLog'
import { claimLocalData, detachFromAccount } from '~/lib/wallet'
import * as codec from '~/sync/codec'
import { SyncEngine } from '~/sync/engine'
import { KeyRotation, PaymentRequiredError } from '~/sync/rotation'
import { createWalletRules } from '~/sync/walletRules'
import usePing from '~/composables/usePing'
import { solidToast } from '~/utils'

export default defineNuxtPlugin(async () => {
  const client = authenticatedClient()

  async function findWallets(ids: string[]) {
    return (await client.wallets.find({ ids })).rows
  }
  const rules = createWalletRules({
    db: () => db,
    // a getter, because reconnecting to the worker replaces `pg`
    pg: () => pg,
    findWallets,
  })
  const engine = new SyncEngine({
    db: () => db,
    pg: () => pg,
    leader: () => leaderEpoch.value,
    async open(handshake) {
      const stream = await client.sync.syncStream(handshake)
      usePing(stream.socket.ws).catch(console.error)
      return stream
    },
    codec,
    hooks: rules,
    findWallets,
    probeSession: checkSession,
    // an untrusted device clears its database when the tab closes, so it keeps nothing offline
    keepEveryWallet: () => session.value?.trusted === true,
    userStream: true,
  })

  const rotation = new KeyRotation({
    db: () => db,
    engine,
    async lock(walletId, takeOver) {
      try {
        return (await client.wallets.lockRotation(walletId, { takeOver }))
          .leaseId
      } catch (err) {
        if (err instanceof APIError && err.code === ErrCode.Aborted) {
          return null
        }
        if (
          err instanceof APIError &&
          err.code === ErrCode.FailedPrecondition
        ) {
          throw new PaymentRequiredError(err.message)
        }
        throw err
      }
    },
    // the subscription we hold may be stale, so we ask the server again. we resolve on the first answer that says the account is paid
    whenPaid: () =>
      new Promise((resolve) => {
        const stop = watch(subscription, (value) => {
          if (!session.value || value?.paid) {
            stop()
            resolve()
          }
        })
        refreshSubscription().catch((err) =>
          console.error('Failed to load the subscription', err),
        )
      }),
    async checkLock(walletId) {
      return (await client.wallets.getRotationLock(walletId)).state
    },
    async unlock(walletId) {
      await client.wallets.unlockRotation(walletId)
    },
  })

  attachLocalData({
    pending: () => engine.status.pending,
    revoked: () => rules.revoked.value.length,
    unflushed: () => unflushed.value,
    clear: () => engine.clear(),
    async detachFromAccount() {
      await engine.stop()
      await detachFromAccount()
    },
  })
  await discardUntrusted()

  // a locked session has no keys to open a stream, so this is how we notice the server ended it. not awaited, so an offline device still shows the unlock modal
  if (lockedSession.value) {
    checkSession().catch((err) =>
      console.error('Failed to check whether the stored session is valid', err),
    )
  }

  // the server refusing a request means another device replaced the session's keys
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
    // the engine isn't running yet, so it can't report this itself
    engine.setStarting(true)
    try {
      // the engine's live queries need the connection itself. `db` only defers plain queries until it is ready
      await whenDatabaseReady()
      // what was stored without an account has no key or owner, so we claim it before uploading anything
      await claimLocalData(userId)
      await engine.start(userId)
    } finally {
      // even after a failed start, so the wallet list stops waiting for the rotations. each one retries until the engine runs
      const resumed = await rotation.resume()
      engine.setStarting(false)
      if (resumed.length > 0) {
        warnResumedRotations()
      }
    }
  }

  /**
   * Warn the user that this device continues rotations it left unfinished. The warning stays until every rotation completes
   */
  function warnResumedRotations() {
    // useI18n needs a component
    const { t } = useNuxtApp().$i18n
    const toast = useToast()
    const id = 'rotations-resumed'
    toast.add({
      id,
      title: t('general.rotationsResumed.title'),
      description: t('general.rotationsResumed.description'),
      color: 'warning',
      icon: 'material-symbols:arming-countdown-outline-rounded',
      duration: 0,
      ui: solidToast,
    })
    const stop = watch(
      () => rotation.status.rotating.length === 0,
      (done) => {
        if (done) {
          toast.remove(id)
          stop()
        }
      },
    )
  }

  // we only listen while leaving would lose changes, so the browser warns only then. a `beforeunload` listener doesn't block the back/forward cache
  // the apps never unload their page: a link to another site opens the browser, and the app keeps running
  let warnOnUnload: ((event: BeforeUnloadEvent) => void) | undefined
  watchEffect(() => {
    if (!import.meta.native && unloadLosesChanges()) {
      if (!warnOnUnload) {
        warnOnUnload = (event) => {
          event.preventDefault()
          // the worker keeps writing while the dialog is up, so this is our last chance to save the data. it also restarts a drain that gave up
          drainDatabase().catch((err) =>
            console.error('Failed to write the local database to disk', err),
          )
          // the browser's dialog doesn't say what is at stake, so we explain it if the user stays
          leavingBlocked.value += 1
        }
        window.addEventListener('beforeunload', warnOnUnload)
      }
    } else if (warnOnUnload) {
      window.removeEventListener('beforeunload', warnOnUnload)
      warnOnUnload = undefined
    }
  })

  // hiding the tab is our last chance with time to spare. `pagehide` runs only about two milliseconds before the page is frozen
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      drainDatabase().catch((err) =>
        console.error('Failed to write the local database to disk', err),
      )
    }
  })

  // another tab logging out or changing the password rewrites the stored session. `onStorage` follows it, and the watch on `session` below stops the engine
  window.addEventListener('storage', onStorage)

  // device settings are shared by every tab
  window.addEventListener('storage', onPreferencesStorage)
  window.addEventListener('storage', onSyncReminderStorage)

  watch(
    () => {
      const { liveStreams, sessionEnded, accountInactive, accountSuspended } =
        engine.status
      return `live streams ${liveStreams}, session ended ${sessionEnded}, inactive ${accountInactive}, suspended ${accountSuspended}`
    },
    (state) => record('sync', state),
    { immediate: true },
  )
  watch(leaderEpoch, (epoch) => record('sync', `leader epoch ${epoch}`))

  // when the leader tab goes away, the engine's live queries silently stop receiving writes, so we restart it. `liveIncrementalQuery` follows `leaderEpoch` by itself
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
    // a frozen page must hold no socket and no leader lock. the lock would stall other tabs, and both keep the page out of the bfcache
    void engine.stop()
    void closeDatabase()
  })

  window.addEventListener('pageshow', async (event) => {
    // a normal load already opened the database and started the engine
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

  /**
   * Record when this device first held a wallet without an account. Runs on each start without a session, and after switching to offline
   */
  async function followFirstData() {
    await whenDatabaseReady()
    const [wallet] = await db
      .select({ id: schema.wallets.id })
      .from(schema.wallets)
      .where(eq(schema.wallets.deleted, false))
      .limit(1)
    // a session may have started meanwhile, and forgotten the dates
    if (!loggedOut.value) {
      return
    }
    // a device whose wallets were all deleted counts again from its next wallet
    if (wallet) {
      recordFirstData()
    } else {
      forgetSyncReminder()
    }
  }
  watch(
    loggedOut,
    (value) => {
      if (value) {
        followFirstData().catch((err) =>
          console.error(
            'Failed to record when this device first held data',
            err,
          ),
        )
      }
    },
    { immediate: true },
  )

  // a locked session has a subscription too, and unlocking it changes nothing about it
  watch(
    () => (session.value ?? lockedSession.value)?.userId,
    () => {
      refreshSubscription().catch((err) =>
        console.error('Failed to load the subscription', err),
      )
    },
    { immediate: true },
  )

  // the server refusing the account may mean it just expired, or that its read window ended, so the banner needs a fresh answer
  // an account in a read window is already inactive, so the end of the window only shows as suspended
  watch(
    [() => engine.status.accountInactive, () => engine.status.accountSuspended],
    (refused, before) => {
      if (refused.some((value, i) => value && !before[i])) {
        refreshSubscription().catch((err) =>
          console.error('Failed to load the subscription', err),
        )
      }
    },
  )

  // a paid account learns of changes made elsewhere, such as a cancelled subscription, when the tab becomes visible again. without payments, nothing changes
  const visibility = useDocumentVisibility()
  watch(visibility, (value) => {
    if (value === 'visible' && subscription.value?.providers.length !== 0) {
      refreshSubscription().catch((err) =>
        console.error('Failed to load the subscription', err),
      )
    }
  })

  // while the account is unpaid, the server pushes a payment made elsewhere as soon as it is credited
  watch(
    () =>
      visibility.value === 'visible' && subscription.value?.paid === false
        ? (session.value ?? lockedSession.value)?.userId
        : undefined,
    (userId, _, onCleanup) => {
      if (userId) {
        onCleanup(followSubscription(userId))
      }
    },
    { immediate: true },
  )

  watch(subscription, (value) => {
    if (value?.active && engine.status.accountInactive) {
      engine.resumeAccount()
    } else if (value?.readable && engine.status.accountSuspended) {
      engine.resumeDownloads()
    }
  })

  const router = useRouter()
  watch(
    () => router.currentRoute.value,
    (route) => {
      const walletId = route.params.walletId
      engine.setDemand('route', typeof walletId === 'string' ? [walletId] : [])
    },
    { immediate: true },
  )

  return { provide: { sync: engine, rotation } }
})
