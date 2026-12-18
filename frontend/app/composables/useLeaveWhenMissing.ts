import { watch } from 'vue'

/**
 * Leave the page once the row it shows turns out to be missing
 */
export default function useLeaveWhenMissing(
  missing: () => boolean,
  leave: () => unknown,
) {
  // leaving shows a toast, and adding a toast reads and changes the toast list. A watchEffect would track that list and leave again forever, so we only watch `missing`
  watch(
    missing,
    (gone) => {
      if (gone) {
        void leave()
      }
    },
    { immediate: true },
  )
}
