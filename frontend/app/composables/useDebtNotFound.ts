/**
 * Tell the user the debt in the route doesn't exist, and send them to the wallet's debts
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useDebtNotFound() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    toast.add({
      title: t('general.debtNotFound.title'),
      description: t('general.debtNotFound.description'),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
    return navigateTo(localePath(`/wallets/${walletId}/debts`), {
      replace: true,
    })
  }
}
