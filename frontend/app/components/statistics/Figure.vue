<script setup lang="ts">
import type { Money } from '~/lib/money'

defineProps<{
  title: string
  amount: Money | number
  currency: string
  /**
   * How much more or less money moved than in the period before, left out where the figure is not compared
   */
  change?: number | null
  up?: boolean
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
        :colored="colored ?? false"
        class="text-highlighted text-2xl font-bold"
      />
      <StatisticsChange v-if="change !== undefined" :change="change" :up="up" />
    </div>
  </div>
</template>
