<script setup lang="ts">
import { formatMoney, moneySign, toMoney, type Money } from '~/lib/money'

const props = withDefaults(
  defineProps<{
    amount: Money | number
    currency: string
    decimals: number
    colored?: boolean
  }>(),
  { colored: true },
)

const numberLocale = useNumberLocale()

const hidden = useAmountsHidden()

// an amount that rounds to zero at its decimals isn't negative
const negative = computed(
  () => moneySign(toMoney(props.amount, props.decimals)) < 0,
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
    >{{ formatMoney(amount, currency, decimals, numberLocale) }}</span
  >
</template>
