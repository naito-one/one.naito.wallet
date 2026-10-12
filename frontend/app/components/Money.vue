<script setup lang="ts">
import { formatMoney, moneyToNumber, type Money } from '~/lib/money'
import { preferences } from '~/lib/preferences'

const props = withDefaults(
  defineProps<{
    amount: Money | number
    currency: string
    colored?: boolean
  }>(),
  { colored: true },
)

const { locale } = useI18n()

const hidden = computed(() => preferences.value.hideAmounts)

const negative = computed(
  () =>
    (typeof props.amount === 'number'
      ? props.amount
      : moneyToNumber(props.amount)) < 0,
)
</script>

<template>
  <!-- hidden amounts are blurred, not replaced, so the layout stays the same -->
  <span
    :class="[
      'transition-[filter]',
      colored
        ? negative
          ? 'text-red-700 dark:text-red-400'
          : 'text-green-700 dark:text-green-400'
        : '',
      hidden ? 'blur-md' : '',
    ]"
    >{{ formatMoney(amount, currency, locale) }}</span
  >
</template>
