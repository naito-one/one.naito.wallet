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
  <!-- hiding the amounts blurs the figure rather than replacing it, so it is unreadable over the user's shoulder and comes back the moment they turn the setting off -->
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
