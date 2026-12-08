import { flushFailures } from '~/db/database'
import { leavingBlocked } from '~/lib/session'
import { solidToast } from '~/utils'

/**
 * Tell the user why the browser asked them to confirm leaving
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useLeavingBlocked() {
  const toast = useToast()
  const { t } = useI18n()

  watch(leavingBlocked, () => {
    // one failed flush is ordinary slowness. repeated failures need the user to act
    const failing = flushFailures.value > 1
    toast.add({
      // a second attempt updates the toast already shown instead of stacking another
      id: 'leaving-blocked',
      title: t('general.leavingBlocked.title'),
      description: failing
        ? t('general.leavingBlocked.failing')
        : t('general.leavingBlocked.description'),
      color: failing ? 'error' : 'warning',
      icon: failing
        ? 'i-material-symbols-error-outline-rounded'
        : 'i-material-symbols-warning-outline-rounded',
      // stays until dismissed, because the user has to act
      duration: failing ? 0 : 10000,
      ui: failing ? solidToast : undefined,
    })
  })
}
