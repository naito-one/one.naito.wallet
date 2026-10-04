import { isUuid } from '~/utils'

/**
 * A route naming a wallet is only entered when its id could be one: PGlite answers a query comparing a `uuid` column against anything else with an error, so the page's queries would throw before it could redirect itself
 *
 * Whether a wallet with that id exists is decided in the `wallet` layout, which has to wait for the wallets stream to catch up first
 */
export default defineNuxtRouteMiddleware((to) => {
  const walletId = to.params.walletId
  if (walletId === undefined) {
    return
  }

  if (typeof walletId !== 'string' || !isUuid(walletId)) {
    return useWalletNotFound()()
  }
})
