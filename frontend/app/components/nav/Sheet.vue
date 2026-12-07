<script setup lang="ts">
// a bottom sheet for phones, built on the browser's own scrolling: a full-screen scroller holds an empty screen above the sheet, and snaps to one or the other
// swiping down anywhere on the sheet scrolls back to the empty screen, which closes it. the sheet and its content scroll as one, so the gesture never fights a nested scroller
// the timings match the Esthemedis website's menu

const open = defineModel<boolean>('open', { required: true })

const scroller = useTemplateRef('scroller')
const sheet = useTemplateRef('sheet')

useModalHistory(open)

/**
 * True while the scroll we started may still run. The sheet is below half its height then, without the user closing it
 */
const scrolling = ref(false)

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
  scrolling.value = true
  setTimeout(() => (scrolling.value = false), 500)
})

// the user pulled the sheet more than halfway down from its open position
// we can't compare with the sheet's height. a sheet taller than the screen opens with less than half of it shown
const onScroll = useThrottleFn(() => {
  if (
    open.value &&
    !scrolling.value &&
    scroller.value &&
    sheet.value &&
    scroller.value.scrollTop < openTop(scroller.value, sheet.value) / 2
  ) {
    open.value = false
  }
}, 100)
</script>
<template>
  <div
    class="fixed inset-0 z-100 bg-black/50 transition-opacity duration-500"
    :class="open ? 'opacity-100' : 'pointer-events-none opacity-0'"
  >
    <div
      ref="scroller"
      class="h-full snap-y snap-mandatory scroll-pt-[calc(env(safe-area-inset-top)+2rem)] scrollbar-none overflow-y-auto overscroll-contain"
      @scroll="onScroll"
    >
      <div class="h-full snap-start" @click="open = false" />
      <div
        ref="sheet"
        class="bg-default relative flow-root snap-start rounded-t-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div class="bg-accented mx-auto mt-4 mb-4 h-1.5 w-12 rounded-full" />
        <slot />
      </div>
    </div>
  </div>
</template>
