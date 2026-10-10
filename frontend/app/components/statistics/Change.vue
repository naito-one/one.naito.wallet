<script setup lang="ts">
const props = defineProps<{
  /**
   * How much more or less money moved than in the period before, or null where no share describes it
   */
  change: number | null
  /**
   * Whether more money is better news, which it is for income and the opposite of for expenses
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

// a rise is good news for money coming in and bad news for money going out, so the colour follows what the figure is rather than which way it moved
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
    <!-- the period before held nothing to compare against, so there is no share to show and the dash says as much -->
    <span>{{ share ?? '—' }}</span>
  </span>
</template>
