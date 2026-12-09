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

// scrollend fires once the finger lifts and the momentum runs out. a fast swipe closes the sheet through its momentum
function onScrollEnd() {
  if (!open.value || !scroller.value || !sheet.value) return
  const top = openTop(scroller.value, sheet.value)
  if (scroller.value.scrollTop >= top) return
  if (scroller.value.scrollTop < top * (1 - CLOSE_THRESHOLD)) open.value = false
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
      @scrollend="onScrollEnd"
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
