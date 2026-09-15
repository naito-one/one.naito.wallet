import { db, pg } from '~/db/database'
import { APIError, ErrCode } from '~/lib/client'
import {
  attachLocalData,
  authenticatedClient,
  discardUntrusted,
  leave,
  session,
  unloadLosesChanges,
} from '~/lib/session'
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
    db,
    pg,
    async open(handshake) {
      const stream = await client.sync.syncStream(handshake)
      usePing(stream.socket.ws).catch(console.error)
      return stream
    },
    async findWallets(ids) {
      return (await client.wallets.find({ ids })).rows
    },
  })

  const rotation = new KeyRotation({
    db,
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
    clear: () => engine.clear(),
  })
  await discardUntrusted()
  window.addEventListener('beforeunload', (event) => {
    if (unloadLosesChanges()) {
      event.preventDefault()
    }
  })
  // TODO: confirm this is necessary, and when it even fires
  window.addEventListener('pagehide', leave)

  watch(
    session,
    async (value) => {
      if (value) {
        await engine.start(value.userId)
        await rotation.resume()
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
