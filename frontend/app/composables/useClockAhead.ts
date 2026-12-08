import { solidToast } from '~/utils'

const TOAST_ID = 'clock-ahead'

/**
 * Warn the user while the server refuses their changes because this device's clock is ahead of the server's
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useClockAhead() {
  const { $sync } = useNuxtApp()
  const toast = useToast()
  const { t } = useI18n()

  // immediate, because the clock may have been found ahead before we mounted
  watch(
    () => $sync.status.clockAhead,
    (ahead, was) => {
      if (ahead) {
        toast.add({
          id: TOAST_ID,
          title: t('general.clockAhead.title'),
          description: t('general.clockAhead.description'),
          color: 'warning',
          icon: 'i-material-symbols-warning-outline-rounded',
          duration: 0,
          ui: solidToast,
        })
      } else if (was) {
        toast.remove(TOAST_ID)
      }
    },
    { immediate: true },
  )
}
