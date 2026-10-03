import { loggedOutElsewhere } from '~/lib/session'

/**
 * Tell the user their session was ended on another device, and send them to the login page
 *
 * Called from `app.vue`, which is mounted whichever page is shown, since the session can end while the user looks at any of them
 */
export default function useRemoteLogout() {
  const localePath = useLocalePath()
  const toast = useToast()
  const { t } = useI18n()

  // immediate, since a probe answered before this is mounted would otherwise leave the user on a page with no session and no explanation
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
