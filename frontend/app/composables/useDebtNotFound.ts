/**
 * Tell the user the debt in the route doesn't exist, and send them to the wallet's debts
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useDebtNotFound() {
  const notFoundToast = useNotFoundToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    notFoundToast('debtNotFound')
    return navigateTo(localePath(`/wallets/${walletId}/debts`), {
      replace: true,
    })
  }
}
