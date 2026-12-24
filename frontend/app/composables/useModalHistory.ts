import type { Ref } from 'vue'

/**
 * Close the modal, drawer or opened part of a chart with the back button instead of leaving the page
 *
 * Everything the user can open and dismiss calls it with its `open` ref
 *
 * @param dismissible False while Back must leave it open, such as during an operation it waits for
 */
export default function useModalHistory(
  open: Ref<boolean>,
  dismissible?: () => boolean,
) {
  useNuxtApp().$modalHistory.track(open, dismissible)
}
