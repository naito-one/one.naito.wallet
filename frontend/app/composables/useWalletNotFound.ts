/**
 * Sends the user back to the wallets overview, because the wallet the route names doesn't exist
 *
 * Used from the global wallet middleware as well as from a component, so it reads the translations through the Nuxt app rather than through `useI18n`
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
