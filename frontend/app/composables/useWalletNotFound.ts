/**
 * Tell the user the wallet in the route doesn't exist, and send them to the wallets overview
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useWalletNotFound() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()
  const localePath = useLocalePath()

  return function notFound() {
    toast.add({
      title: t('general.walletNotFound.title'),
      description: t('general.walletNotFound.description'),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
    return navigateTo(localePath('/'), {
      replace: true,
    })
  }
}
