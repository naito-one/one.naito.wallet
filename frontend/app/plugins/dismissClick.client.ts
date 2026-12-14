// a press outside an open dropdown, popover or select only closes it
// we stop the click that follows, so it never reaches the element under the pointer
// a press in a dialog opened above the control counts as inside it, such as the list of a touch select in a popover
// tooltips are ignored, and so is the trigger of the open control, since the trigger closes the control itself
// a tip doesn't count, since it only hides on a press elsewhere. A press on the element a tip points at goes through too, since the tip asks the user to press it
const OPEN_POPPER =
  '[data-reka-popper-content-wrapper]:not(:has([role=tooltip], [data-tip-popover]))'

export default defineNuxtPlugin(() => {
  let dismissing = false

  window.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Element
      const poppers = Array.from(document.querySelectorAll(OPEN_POPPER))
      const dialog = target.closest('[role=dialog]')
      dismissing =
        poppers.length > 0 &&
        !poppers.some(
          (popper) =>
            popper.contains(target) ||
            (dialog !== null &&
              popper.compareDocumentPosition(dialog) &
                Node.DOCUMENT_POSITION_FOLLOWING),
        ) &&
        !target.closest('[aria-expanded=true], [data-tip-target]')
    },
    true,
  )

  window.addEventListener(
    'click',
    (event) => {
      if (!dismissing) return
      dismissing = false
      event.preventDefault()
      event.stopPropagation()
      // on touch, Reka waits for a click on `document` before closing, so we send it one
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    },
    true,
  )
})
