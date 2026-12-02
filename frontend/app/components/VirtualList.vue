<script setup lang="ts" generic="T">
import { useVirtualizer, useWindowVirtualizer } from '@tanstack/vue-virtual'

const {
  items,
  keyOf,
  scroller,
  estimateSize,
  gap = 0,
} = defineProps<{
  items: T[]
  keyOf: (item: T) => string | number
  /**
   * Element whose scrolling moves the list. Null until it is mounted. Leave it out when the page scrolls
   */
  scroller?: HTMLElement | null
  /**
   * Height of a typical item, in pixels
   */
  estimateSize: number
  /**
   * Space between items, in pixels
   */
  gap?: number
}>()

defineSlots<{ default(props: { item: T }): unknown }>()

const list = useTemplateRef<HTMLElement>('list')

// whether the page scrolls rather than an element. Callers never switch between the two
const onPage = scroller === undefined
const scrollElement = () => (onPage ? document.documentElement : scroller)

// the virtualizer needs the distance from the top of the scrolled content to the list
const scrollMargin = ref(0)

function measure() {
  const element = scrollElement()
  if (!element || !list.value) {
    return
  }
  // the page's viewport starts at the top of the window, an element's at its own top
  const viewportTop = onPage ? 0 : element.getBoundingClientRect().top
  scrollMargin.value =
    list.value.getBoundingClientRect().top - viewportTop + element.scrollTop
}

// content above the list changes height with the data and the screen width. Watching the scrolled content catches those changes
useResizeObserver(
  () => [...(scrollElement()?.children ?? [])] as HTMLElement[],
  measure,
)

const options = computed(() => ({
  count: items.length,
  estimateSize: () => estimateSize,
  gap,
  scrollMargin: scrollMargin.value,
  getItemKey: (index: number) => keyOf(items[index]!),
}))

const virtualizer = onPage
  ? useWindowVirtualizer(options)
  : useVirtualizer(
      computed(() => ({ ...options.value, getScrollElement: () => scroller })),
    )

// when an item above the scroll position changes height, the virtualizer scrolls by the difference. Each scroll can put the next item above that position too. That chain can carry the user to the middle of the list. Our estimate is a typical item's height, so there is little to make up for
virtualizer.value.shouldAdjustScrollPositionOnItemSizeChange = () => false

function measureItem(element: unknown) {
  if (element instanceof Element) {
    virtualizer.value.measureElement(element)
  }
}
</script>

<template>
  <ul
    ref="list"
    class="relative w-full"
    :style="{ height: `${virtualizer.getTotalSize()}px` }"
  >
    <li
      v-for="row of virtualizer.getVirtualItems()"
      :key="row.key.toString()"
      :ref="measureItem"
      :data-index="row.index"
      class="absolute inset-x-0 top-0"
      :style="{ transform: `translateY(${row.start - scrollMargin}px)` }"
    >
      <slot :item="items[row.index]!" />
    </li>
  </ul>
</template>
