/**
 * Tell the user the budget in the route doesn't exist, and send them to the wallet's budgets
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useBudgetNotFound() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()
  const localePath = useLocalePath()

  return function notFound(walletId: string) {
    toast.add({
      title: t('general.budgetNotFound.title'),
      description: t('general.budgetNotFound.description'),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
    return navigateTo(localePath(`/wallets/${walletId}/budgets`), {
      replace: true,
    })
  }
}
