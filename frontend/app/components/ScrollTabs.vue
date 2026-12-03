<script setup lang="ts">
// tabs without content, which scroll sideways when they don't fit. takes the props of UTabs
const tabs = useTemplateRef('tabs')

// UTabs only exposes its triggers. their parent is the list that scrolls
const veil = useScrollVeil(() => tabs.value?.triggersRef[0]?.$el.parentElement)
</script>

<template>
  <UTabs
    ref="tabs"
    :content="false"
    :ui="{
      list: `overflow-x-auto overflow-y-hidden flex-nowrap ${veil}`,
      trigger: 'shrink-0',
    }"
  />
</template>
