/**
 * Tell the user when the server refused some of their changes for good. The sync engine dropped those changes
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useChangesRefused() {
  const { $sync } = useNuxtApp()
  const toast = useToast()
  const { t } = useI18n()

  // immediate, because rows may have been dropped before we mounted
  watch(
    () => $sync.status.dropped.length,
    (count) => {
      if (count === 0) {
        return
      }
      $sync.status.dropped = []
      toast.add({
        title: t('general.changesRefused.title'),
        description: t('general.changesRefused.description', count),
        color: 'warning',
        icon: 'i-material-symbols-warning-outline-rounded',
        duration: 0,
      })
    },
    { immediate: true },
  )
}
