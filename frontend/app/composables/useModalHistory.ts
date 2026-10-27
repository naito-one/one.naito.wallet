import type { Ref } from 'vue'

/**
 * Close the modal or drawer with the back button instead of leaving the page
 *
 * Every overlay that the user can dismiss calls it with its `open` ref
 *
 * @param dismissible False while Back must leave it open, such as during an operation it waits for
 */
export default function useModalHistory(
  open: Ref<boolean>,
  dismissible?: () => boolean,
) {
  useNuxtApp().$modalHistory.track(open, dismissible)
}
