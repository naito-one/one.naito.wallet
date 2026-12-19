import { SESSION_ENDED_TOAST_ID } from './useRemoteLogout'

/**
 * Id shared by every not-found toast, so a session-ended toast can remove it
 */
export const NOT_FOUND_TOAST_ID = 'not-found'

type NotFoundKey =
  'walletNotFound' | 'debtNotFound' | 'plannedNotFound' | 'budgetNotFound'

/**
 * Tell the user the row in the route doesn't exist
 *
 * We say nothing while a session-ended toast is shown. Ending the session removes rows, and that toast already explains why
 *
 * Works outside components, such as in the wallet middleware
 */
export default function useNotFoundToast() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()

  return function notFoundToast(key: NotFoundKey) {
    if (toast.toasts.value.some(({ id }) => id === SESSION_ENDED_TOAST_ID)) {
      return
    }
    toast.add({
      id: NOT_FOUND_TOAST_ID,
      title: t(`general.${key}.title`),
      description: t(`general.${key}.description`),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
  }
}
