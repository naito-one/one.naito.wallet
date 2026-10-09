import { isUuid } from '~/utils'

/**
 * A route naming a wallet is only entered when its id could be one: PGlite answers a query comparing a `uuid` column against anything else with an error, so the page's queries would throw before it could redirect itself
 *
 * The same holds for a route naming a debt or a planned payment inside the wallet
 *
 * Whether a wallet with that id exists is decided in the `wallet` layout, and whether the debt or the planned payment does in its own page, each of which has to wait for its stream to catch up first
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
  if (debtId !== undefined && (typeof debtId !== 'string' || !isUuid(debtId))) {
    return useDebtNotFound()(walletId)
  }

  const plannedId = to.params.plannedId
  if (
    plannedId !== undefined &&
    (typeof plannedId !== 'string' || !isUuid(plannedId))
  ) {
    return usePlannedNotFound()(walletId)
  }
})
