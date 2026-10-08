import { flushFailures } from '~/db/database'
import { leavingBlocked } from '~/lib/session'

/**
 * Tell the user why the browser asked them to confirm leaving, which the browser's own dialog does not say
 *
 * Called from `app.vue`, which is mounted whichever page is shown, since the user can try to leave from any of them. Whether they left or stayed, the toast is only ever seen if they stayed
 */
export default function useLeavingBlocked() {
  const toast = useToast()
  const { t } = useI18n()

  watch(leavingBlocked, () => {
    // writing to disk failing once is ordinary slowness, and the flush that follows usually works. Failing round after round is not, and the user has to decide what to do about it
    const failing = flushFailures.value > 1
    toast.add({
      title: t('general.leavingBlocked.title'),
      description: failing
        ? t('general.leavingBlocked.failing')
        : t('general.leavingBlocked.description'),
      color: failing ? 'error' : 'warning',
      icon: failing
        ? 'i-material-symbols-error-outline-rounded'
        : 'i-material-symbols-warning-outline-rounded',
      // one that keeps failing stays until the user dismisses it, since it asks them to act
      duration: failing ? 0 : 10000,
    })
  })
}
