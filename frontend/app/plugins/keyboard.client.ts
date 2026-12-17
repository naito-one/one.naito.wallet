// iOS covers the page with the keyboard without resizing it, in Safari and in the app. Only the visual viewport tells where the keyboard starts
// we scroll the focused field above the keyboard, with room left for the floating buttons at the bottom of a form. iOS doesn't scroll to it
// we write the part of the page left visible into `--visible-top` and `--visible-height`. Centred modals stay inside it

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

  // iOS moves the visual viewport over the page to show the focused field, so the visible part can start below the top of the page
  function track() {
    const style = document.documentElement.style
    // a pinch zoom shrinks the visual viewport too, and modals must not follow it
    if (viewport!.scale !== 1) {
      style.removeProperty('--visible-top')
      style.removeProperty('--visible-height')
      return
    }
    style.setProperty('--visible-top', `${viewport!.offsetTop}px`)
    style.setProperty('--visible-height', `${viewport!.height}px`)
  }

  // the field is focused before the keyboard opens, and the viewport shrinks once it is open
  document.addEventListener('focusin', reveal)
  viewport.addEventListener('resize', reveal)
  viewport.addEventListener('resize', track)
  viewport.addEventListener('scroll', track)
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
