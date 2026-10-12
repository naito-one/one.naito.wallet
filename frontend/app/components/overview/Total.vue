<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { moneyToNumber } from '~/lib/money'

const props = defineProps<{
  loading: boolean
  accounts: AccountWithBalance[]
  /**
   * The wallet's own currency, which the total is shown in
   */
  currency: string
}>()

// TODO: handle the fact that there can be many currencies
const total = computed(() =>
  props.accounts.reduce(
    (sum, account) => sum + moneyToNumber(account.balance),
    0,
  ),
)
</script>

<template>
  <div class="w-full">
    <h2 class="text-muted text-lg">
      {{ $t('components.overviewTotal.title') }}
    </h2>
    <USkeleton v-if="loading && accounts.length === 0" class="h-9 w-48" />
    <Money
      v-else
      :colored="false"
      :amount="total"
      :currency="currency"
      class="text-highlighted text-3xl font-bold"
    />
  </div>
</template>
