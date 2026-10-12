/**
 * Tell the user the planned payment in the route doesn't exist, and send them to the wallet's planned payments
 *
 * Works outside components, such as in the wallet middleware
 */
export default function usePlannedNotFound() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    toast.add({
      title: t('general.plannedNotFound.title'),
      description: t('general.plannedNotFound.description'),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
    return navigateTo(localePath(`/wallets/${walletId}/planned`), {
      replace: true,
    })
  }
}
