import { createModalHistory } from '~/lib/modalHistory'

/**
 * Mouse buttons the browser uses to go back and forward
 */
const HISTORY_BUTTONS = [3, 4]

export default defineNuxtPlugin(() => {
  // a click outside a modal closes it, which goes back once, and the browser then goes back again for the same button
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (HISTORY_BUTTONS.includes(event.button)) {
        event.stopPropagation()
      }
    },
    { capture: true },
  )
  return {
    provide: { modalHistory: createModalHistory(useRouter()) },
  }
})
