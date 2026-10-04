/**
 * Sends the user back to the wallet's debts, because the debt the route names doesn't exist
 *
 * Used from the global wallet middleware as well as from a component, so it reads the translations through the Nuxt app rather than through `useI18n`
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
