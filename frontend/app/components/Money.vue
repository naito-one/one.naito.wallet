<script setup lang="ts">
import { formatMoney, moneyToNumber, type Money } from '~/lib/money'

const props = defineProps<{
  amount: Money | number
  currency: string
}>()

const { locale } = useI18n()

const negative = computed(
  () =>
    (typeof props.amount === 'number'
      ? props.amount
      : moneyToNumber(props.amount)) < 0,
)
</script>

<template>
  <span class="font-medium" :class="negative ? 'text-error' : 'text-success'">{{
    formatMoney(amount, currency, locale)
  }}</span>
</template>
