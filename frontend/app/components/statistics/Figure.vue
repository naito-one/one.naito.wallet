<script setup lang="ts">
import type { Money } from '~/lib/money'

defineProps<{
  title: string
  amount: Money
  currency: string
  decimals: number
  /**
   * Amount of the previous period, to show the change since. Undefined if not compared
   */
  previous?: Money
  spending?: boolean
  colored?: boolean
}>()
</script>

<template>
  <div class="flex flex-col">
    <span class="text-muted text-sm">{{ title }}</span>
    <div class="flex items-baseline gap-2">
      <Money
        :amount="amount"
        :currency="currency"
        :decimals="decimals"
        :colored="colored ?? false"
        class="text-highlighted text-2xl font-bold"
      />
      <StatisticsChange
        v-if="previous !== undefined"
        :current="amount"
        :previous="previous"
        :spending="spending"
      />
    </div>
  </div>
</template>
