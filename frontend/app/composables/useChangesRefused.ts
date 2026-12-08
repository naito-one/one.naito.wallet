import { solidToast } from '~/utils'

/**
 * Tell the user when the server refused some of their changes for good. The sync engine dropped those changes
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useChangesRefused() {
  const { $sync } = useNuxtApp()
  const toast = useToast()
  const { t } = useI18n()
  // changes refused while the toast is open. a later batch replaces the toast text, so the count has to include the earlier batches
  let refused = 0

  // immediate, because rows may have been dropped before we mounted
  watch(
    () => $sync.status.dropped.length,
    (count) => {
      if (count === 0) {
        return
      }
      $sync.status.dropped = []
      refused += count
      toast.add({
        id: 'changes-refused',
        title: t('general.changesRefused.title'),
        description: t('general.changesRefused.description', refused),
        color: 'warning',
        icon: 'i-material-symbols-warning-outline-rounded',
        duration: 0,
        ui: solidToast,
        'onUpdate:open': (open: boolean) => {
          if (!open) {
            refused = 0
          }
        },
      })
    },
    { immediate: true },
  )
}
