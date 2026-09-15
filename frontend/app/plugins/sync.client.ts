import { db, pg } from '~/db/database'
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
    (value) => (value ? engine.start(value.userId) : engine.stop()),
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

  return { provide: { sync: engine } }
})
