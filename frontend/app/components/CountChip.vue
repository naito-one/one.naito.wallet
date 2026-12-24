<script setup lang="ts">
const props = defineProps<{
  /**
   * Number shown in the chip, up to 99. The chip is hidden when it is zero, null or undefined
   */
  count?: number | null
  /**
   * Sit on the top edge of a button with a border, instead of inside the corner of a ghost button
   */
  edge?: boolean
}>()

const text = computed(() =>
  props.count ? String(Math.min(99, props.count)) : undefined,
)
</script>

<template>
  <UChip
    :text="text"
    :show="Boolean(text)"
    size="3xl"
    inset
    color="neutral"
    :ui="{
      base: `size-5 ${edge ? 'translate-x-2 -translate-y-1/2 rtl:-translate-x-2' : '-translate-x-1 translate-y-1 rtl:translate-x-1'} rtl:left-0 rtl:right-[unset]! pointer-events-none`,
    }"
  >
    <slot />
  </UChip>
</template>
