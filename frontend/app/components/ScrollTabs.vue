<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

// tabs without content, which scroll sideways when they don't fit. takes the props of UTabs
const tabs = useTemplateRef('tabs')
const attrs = useAttrs()

// UTabs only exposes its triggers. their parent is the list that scrolls
const list = () =>
  tabs.value?.triggersRef[0]?.$el.parentElement as HTMLElement | undefined
const veil = useScrollVeil(list)

/**
 * Scroll the given tab to the middle of the list, so the user sees that more tabs are on either side
 */
function center(value: string | number) {
  // the parent may store the selected tab in the route, which updates later, so we find the tab by its value instead of its state
  const index = (attrs.items as TabsItem[]).findIndex(
    (item) => item.value === value,
  )
  const el = list()
  const trigger: HTMLElement | undefined = tabs.value?.triggersRef[index]?.$el
  if (!el || !trigger) return
  const listBox = el.getBoundingClientRect()
  const triggerBox = trigger.getBoundingClientRect()
  el.scrollBy({
    left:
      triggerBox.left +
      triggerBox.width / 2 -
      (listBox.left + listBox.width / 2),
    behavior: 'smooth',
  })
}
</script>

<template>
  <UTabs
    ref="tabs"
    :content="false"
    :ui="{
      list: `overflow-x-auto overflow-y-hidden flex-nowrap ${veil}`,
      trigger: 'shrink-0',
    }"
    @update:model-value="center"
  />
</template>
