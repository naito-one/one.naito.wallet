import { solidToast } from '~/utils'
import { accountDeleted, loggedOutElsewhere, session } from '~/lib/session'
import { NOT_FOUND_TOAST_ID } from './useNotFoundToast'

/**
 * Id shared by the logged-out and account-deleted toasts, so logging in again removes either
 */
export const SESSION_ENDED_TOAST_ID = 'session-ended'

/**
 * Tell the user their session was ended on another device, and send them to the login page
 *
 * Tell the user their account no longer exists, and send them to their wallets. The wallets stay on this device
 *
 * Either message stays until the user logs in again. It replaces a not-found toast, because ending the session removes rows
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
        id: SESSION_ENDED_TOAST_ID,
        title: t('general.loggedOutElsewhere.title'),
        description: t('general.loggedOutElsewhere.description'),
        color: 'warning',
        icon: 'i-material-symbols-warning-outline-rounded',
        duration: 0,
        ui: solidToast,
      })
      toast.remove(NOT_FOUND_TOAST_ID)
      await navigateTo(localePath('/login'))
    },
    { immediate: true },
  )

  watch(
    accountDeleted,
    async (deleted) => {
      if (!deleted) {
        return
      }
      accountDeleted.value = false
      toast.add({
        id: SESSION_ENDED_TOAST_ID,
        title: t('general.accountDeleted.title'),
        description: t('general.accountDeleted.description'),
        color: 'warning',
        icon: 'i-material-symbols-warning-outline-rounded',
        duration: 0,
        ui: solidToast,
      })
      toast.remove(NOT_FOUND_TOAST_ID)
      await navigateTo(localePath('/'))
    },
    { immediate: true },
  )

  watch(session, (current) => {
    if (current) {
      toast.remove(SESSION_ENDED_TOAST_ID)
    }
  })
}
