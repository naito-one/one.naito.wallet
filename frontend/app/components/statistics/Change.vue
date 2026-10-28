<script setup lang="ts">
import { negateMoney, type Money } from '~/lib/money'
import { changeRatio } from '~/lib/statistics'

const props = defineProps<{
  current: Money
  previous: Money
  /**
   * Whether the amounts are expenses. We then compare the amounts spent, and a rise is bad
   */
  spending?: boolean
}>()

const numberLocale = useNumberLocale()

const change = computed(() =>
  props.spending
    ? changeRatio(negateMoney(props.current), negateMoney(props.previous))
    : changeRatio(props.current, props.previous),
)

const share = computed(() => {
  if (change.value === null) {
    return null
  }
  return new Intl.NumberFormat(numberLocale.value, {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(change.value)
})

const icon = computed(() => {
  if (change.value === null || change.value === 0) {
    return 'material-symbols:trending-flat-rounded'
  }
  return change.value > 0
    ? 'material-symbols:trending-up-rounded'
    : 'material-symbols:trending-down-rounded'
})

const color = computed(() => {
  if (change.value === null || change.value === 0) {
    return 'text-muted'
  }
  const good = props.spending ? change.value < 0 : change.value > 0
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
