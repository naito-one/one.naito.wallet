<script setup lang="ts">
// a bottom sheet for phones, built on the browser's own scrolling: a full-screen scroller holds an empty screen above the sheet
// the sheet and its content scroll as one, so one swipe can scroll the menu back to its top and keep going to close it
// we don't use CSS scroll snapping. the browser picks the snap point by the swipe's direction, so even a short swipe down would close the sheet
// the timings match the Esthemedis website's menu

const open = defineModel<boolean>('open', { required: true })

const scroller = useTemplateRef('scroller')
const sheet = useTemplateRef('sheet')

useModalHistory(open)

/**
 * How far the user must pull the sheet down for it to close, as a share of the distance from open to closed. A shorter pull springs back open
 */
const CLOSE_THRESHOLD = 0.5

/**
 * Get the scroll position where the sheet is fully open
 *
 * The sheet's top is then below the status bar and a small gap. When the sheet is shorter than the screen, the scroller stops earlier, at its end
 */
function openTop(scroller: HTMLElement, sheet: HTMLElement) {
  return Math.min(
    sheet.offsetTop - parseFloat(getComputedStyle(scroller).scrollPaddingTop),
    scroller.scrollHeight - scroller.clientHeight,
  )
}

watch(open, (value) => {
  if (!scroller.value || !sheet.value) return
  scroller.value.scrollTo({
    top: value ? openTop(scroller.value, sheet.value) : 0,
    behavior: 'smooth',
  })
})

/**
 * Whether the sheet is pulled down far enough to close once the user lets go
 */
function pastThreshold(scroller: HTMLElement, sheet: HTMLElement) {
  return scroller.scrollTop < openTop(scroller, sheet) * (1 - CLOSE_THRESHOLD)
}

// a finger on the screen keeps the sheet where it is, whatever the scroll position
let touching = false
function onTouch(event: TouchEvent) {
  touching = event.touches.length > 0
}

// a finger landing during the opening animation stops it, so it doesn't fight the user's swipe
function onTouchStart(event: TouchEvent) {
  onTouch(event)
  scroller.value?.scrollTo({
    top: scroller.value.scrollTop,
    behavior: 'instant',
  })
}

// once the finger has lifted, momentum carrying the sheet past the threshold closes it at once, without waiting for the scroll to settle
// we only close while scrolling down, since opening scrolls up through the same positions
let lastScrollTop = 0
function onScroll() {
  if (!scroller.value || !sheet.value) return
  const scrollingDown = scroller.value.scrollTop < lastScrollTop
  lastScrollTop = scroller.value.scrollTop
  if (
    open.value &&
    !touching &&
    scrollingDown &&
    pastThreshold(scroller.value, sheet.value)
  )
    open.value = false
}

// scrollend fires once the finger lifts and the momentum runs out, which settles a sheet the momentum left short of the threshold
function onScrollEnd() {
  if (!open.value || !scroller.value || !sheet.value) return
  const top = openTop(scroller.value, sheet.value)
  if (scroller.value.scrollTop >= top) return
  if (pastThreshold(scroller.value, sheet.value)) open.value = false
  else scroller.value.scrollTo({ top, behavior: 'smooth' })
}
</script>
<template>
  <div
    class="fixed inset-0 z-100 bg-black/50 transition-opacity duration-500"
    :class="open ? 'opacity-100' : 'pointer-events-none opacity-0'"
  >
    <div
      ref="scroller"
      class="h-full scroll-pt-[calc(env(safe-area-inset-top)+2rem)] scrollbar-none overflow-y-auto overscroll-contain"
      @scroll.passive="onScroll"
      @scrollend="onScrollEnd"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouch"
      @touchcancel.passive="onTouch"
    >
      <div class="h-full" @click="open = false" />
      <div
        ref="sheet"
        class="bg-default relative flow-root rounded-t-xl pb-(--safe-bottom)"
      >
        <div class="bg-accented mx-auto mt-4 mb-4 h-1.5 w-12 rounded-full" />
        <slot />
      </div>
    </div>
  </div>
</template>
