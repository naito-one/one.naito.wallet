import { offlineAllowed } from '~/lib/store'

/**
 * Returns true if this device's trial without an account ended. Tells the user with a toast once the page is mounted
 */
export default function useOfflineTrialEnded(): boolean {
  const ended = !offlineAllowed()
  const toast = useToast()
  const { t } = useI18n()
  onMounted(() => {
    if (ended) {
      toast.add({
        // one toast, even when the user goes between login and signup
        id: 'offline-trial-ended',
        title: t('general.offlineTrialEnded.title'),
        description: t('general.offlineTrialEnded.description'),
        icon: 'material-symbols:info-outline-rounded',
        color: 'neutral',
        duration: 10000,
      })
    }
  })
  return ended
}
