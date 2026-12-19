/**
 * Tell the user the planned payment in the route doesn't exist, and send them to the wallet's planned payments
 *
 * Works outside components, such as in the wallet middleware
 */
export default function usePlannedNotFound() {
  const notFoundToast = useNotFoundToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    notFoundToast('plannedNotFound')
    return navigateTo(localePath(`/wallets/${walletId}/planned`), {
      replace: true,
    })
  }
}
