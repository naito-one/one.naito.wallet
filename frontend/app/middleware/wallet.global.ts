import { isUuid } from '~/utils'

/**
 * A route naming a wallet is only entered when its id could be one: PGlite answers a query comparing a `uuid` column against anything else with an error, so the page's queries would throw before it could redirect itself
 *
 * The same holds for a route naming a debt inside the wallet
 *
 * Whether a wallet with that id exists is decided in the `wallet` layout, and whether the debt does in the debt's own page, each of which has to wait for its stream to catch up first
 */
export default defineNuxtRouteMiddleware((to) => {
  // `/wallets` names no wallet and has no page of its own, so it stands for the list of them, which is the home page
  if (to.path === '/wallets' || to.path === '/wallets/') {
    return navigateTo('/', { redirectCode: 301 })
  }

  const walletId = to.params.walletId
  if (walletId === undefined) {
    return
  }

  if (typeof walletId !== 'string' || !isUuid(walletId)) {
    return useWalletNotFound()()
  }

  const debtId = to.params.debtId
  if (debtId === undefined) {
    return
  }

  if (typeof debtId !== 'string' || !isUuid(debtId)) {
    return useDebtNotFound()(walletId)
  }
})
