/**
 * Tell the user the wallet in the route doesn't exist, and send them to the wallets overview
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useWalletNotFound() {
  const notFoundToast = useNotFoundToast()
  const localePath = useLocalePath()

  return function notFound() {
    notFoundToast('walletNotFound')
    return navigateTo(localePath('/'), {
      replace: true,
    })
  }
}
