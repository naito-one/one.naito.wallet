// scroll the focused field above the keyboard, with room left for the floating buttons at the bottom of a form
// Safari on iOS covers the page with the keyboard without resizing it, and doesn't scroll to the field, so only the visual viewport tells where the keyboard starts
// height of the floating buttons of a form, plus a gap
const ROOM = 96

export default defineNuxtPlugin(() => {
  const viewport = window.visualViewport
  // only a touch screen opens a keyboard over the page
  if (!viewport || !matchMedia('(pointer: coarse)').matches) return

  function reveal() {
    const field = document.activeElement
    if (
      !(field instanceof HTMLInputElement) &&
      !(field instanceof HTMLTextAreaElement)
    ) {
      return
    }
    const visibleBottom = viewport!.offsetTop + viewport!.height - ROOM
    const hidden = field.getBoundingClientRect().bottom - visibleBottom
    if (hidden > 0) {
      scroller(field)?.scrollBy({ top: hidden, behavior: 'smooth' })
    }
  }

  // the field is focused before the keyboard opens, and the viewport shrinks once it is open
  document.addEventListener('focusin', reveal)
  viewport.addEventListener('resize', reveal)
})

/**
 * Get the element that scrolls `element` into view, such as the body of a modal
 *
 * @returns null when `element` is inside a fixed one, such as a bar docked to the bottom of the screen, which no scroll moves
 */
function scroller(element: Element): Element | null {
  let node = element.parentElement
  while (node) {
    const { overflowY, position } = getComputedStyle(node)
    if (position === 'fixed') {
      return null
    }
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    ) {
      return node
    }
    node = node.parentElement
  }
  return document.scrollingElement
}
