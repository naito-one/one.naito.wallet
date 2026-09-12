import { db, pg } from '~/db/database'
import getRequestClient from '~/lib/getRequestClient'
import { session } from '~/lib/session'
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

export default defineNuxtPlugin(() => {
  const client = getRequestClient().with({
    auth: () =>
      session.value
        ? { authorization: `Bearer ${session.value.token}` }
        : undefined,
  })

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
