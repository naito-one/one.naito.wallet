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

const format = computed(
  () =>
    new Intl.NumberFormat(numberLocale.value, {
      style: 'percent',
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    }),
)

/**
 * The change as text. Null when there is nothing to compare against, or when it rounds to no change
 */
const share = computed(() => {
  if (change.value === null) {
    return null
  }
  const text = format.value.format(change.value)
  return format.value.format(0) === text ? null : text
})

const rising = computed(() => (change.value ?? 0) > 0)

const color = computed(() =>
  (props.spending ? !rising.value : rising.value)
    ? 'text-green-700 dark:text-green-400'
    : 'text-red-700 dark:text-red-400',
)
</script>

<template>
  <!-- fainter than the amount it follows -->
  <span
    v-if="share !== null"
    :class="['inline-flex items-center gap-1 text-sm', color]"
  >
    <UIcon
      :name="
        rising
          ? 'material-symbols:trending-up-rounded'
          : 'material-symbols:trending-down-rounded'
      "
    />
    <span>{{ share }}</span>
  </span>
</template>
