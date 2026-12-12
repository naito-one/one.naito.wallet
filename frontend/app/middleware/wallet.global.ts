import { isUuid } from '~/lib/shared'

/**
 * Send the user away from a route whose walletId, debtId, plannedId or budgetId isn't a UUID
 *
 * PGlite throws on a `uuid` comparison against anything else, so the page's queries would fail before it could redirect. Whether the row exists is checked by the `wallet` layout and the detail pages, once their streams caught up
 */
export default defineNuxtRouteMiddleware((to) => {
  // `/wallets` has no page of its own, and the home page lists the wallets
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

  const budgetId = to.params.budgetId
  if (
    budgetId !== undefined &&
    (typeof budgetId !== 'string' || !isUuid(budgetId))
  ) {
    return useBudgetNotFound()(walletId)
  }
})
