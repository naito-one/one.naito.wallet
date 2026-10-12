<script setup lang="ts">
const props = defineProps<{
  /**
   * Ratio of change since the previous period. Null if it can't be computed
   */
  change: number | null
  /**
   * Whether an increase is good, such as for income
   */
  up?: boolean
}>()

const { locale } = useI18n()

const share = computed(() => {
  if (props.change === null) {
    return null
  }
  return new Intl.NumberFormat(locale.value, {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(props.change)
})

const icon = computed(() => {
  if (props.change === null || props.change === 0) {
    return 'material-symbols:trending-flat-rounded'
  }
  return props.change > 0
    ? 'material-symbols:trending-up-rounded'
    : 'material-symbols:trending-down-rounded'
})

const color = computed(() => {
  if (props.change === null || props.change === 0) {
    return 'text-muted'
  }
  const good = props.up !== false ? props.change > 0 : props.change < 0
  return good
    ? 'text-green-700 dark:text-green-400'
    : 'text-red-700 dark:text-red-400'
})
</script>

<template>
  <span :class="['inline-flex items-center gap-1 text-sm', color]">
    <UIcon :name="icon" />
    <!-- a dash when there is nothing to compare against -->
    <span>{{ share ?? '—' }}</span>
  </span>
</template>
