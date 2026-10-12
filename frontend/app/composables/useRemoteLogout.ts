import { loggedOutElsewhere } from '~/lib/session'

/**
 * Tell the user their session was ended on another device, and send them to the login page
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useRemoteLogout() {
  const localePath = useLocalePath()
  const toast = useToast()
  const { t } = useI18n()

  // immediate, because the session may have ended before we mounted
  watch(
    loggedOutElsewhere,
    async (ended) => {
      if (!ended) {
        return
      }
      loggedOutElsewhere.value = false
      toast.add({
        title: t('general.loggedOutElsewhere.title'),
        description: t('general.loggedOutElsewhere.description'),
        color: 'warning',
        icon: 'i-material-symbols-warning-outline-rounded',
        duration: 0,
      })
      await navigateTo(localePath('/login'))
    },
    { immediate: true },
  )
}
