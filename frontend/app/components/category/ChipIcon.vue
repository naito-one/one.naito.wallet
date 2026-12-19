<script setup lang="ts">
const ICONS = {
  planned: 'material-symbols:date-range-outline-rounded',
  share: 'material-symbols:call-split-rounded',
}

defineProps<{
  icon: string
  color: string
  /**
   * Where a record comes from, shown as an icon over its category
   */
  chip: keyof typeof ICONS | null
}>()
</script>

<template>
  <UChip
    :show="chip !== null"
    size="3xl"
    inset
    class="shrink-0 self-start"
    color="neutral"
    :ui="{ base: 'size-5 translate-x-1 -translate-y-1 rtl:-translate-x-1' }"
  >
    <CategoryIcon :icon="icon" :color="color" class="size-10" />
    <template #content>
      <UIcon v-if="chip" :name="ICONS[chip]" class="size-3.5" />
    </template>
    <span v-if="chip" class="sr-only">{{
      $t(`components.categoryChipIcon.${chip}`)
    }}</span>
  </UChip>
</template>
