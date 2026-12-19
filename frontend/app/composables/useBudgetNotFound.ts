/**
 * Tell the user the budget in the route doesn't exist, and send them to the wallet's budgets
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useBudgetNotFound() {
  const notFoundToast = useNotFoundToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    notFoundToast('budgetNotFound')
    return navigateTo(localePath(`/wallets/${walletId}/budgets`), {
      replace: true,
    })
  }
}
