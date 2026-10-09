/**
 * Sends the user back to the wallet's planned payments, because the planned payment the route names doesn't exist
 *
 * Used from the global wallet middleware as well as from a component, so it reads the translations through the Nuxt app rather than through `useI18n`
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
