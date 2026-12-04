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

watch(open, (value) => {
  if (!scroller.value || !sheet.value) return
  // the top of the sheet, below the status bar and a small gap. the browser stops earlier when the sheet is shorter than the screen
  const top =
    sheet.value.offsetTop -
    parseFloat(getComputedStyle(scroller.value).scrollPaddingTop)
  scroller.value.scrollTo({ top: value ? top : 0, behavior: 'smooth' })
  scrolling.value = true
  setTimeout(() => (scrolling.value = false), 500)
})

// the user pulled the sheet down past half its height
const onScroll = useThrottleFn(() => {
  if (
    open.value &&
    !scrolling.value &&
    scroller.value &&
    sheet.value &&
    scroller.value.scrollTop < sheet.value.scrollHeight / 2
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
