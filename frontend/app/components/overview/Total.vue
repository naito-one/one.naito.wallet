<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { addMoney, ZERO_MONEY } from '~/lib/money'
import { convertMoney, rateInMain } from '~/lib/rates'

const props = defineProps<{
  loading: boolean
  accounts: AccountWithBalance[]
  /**
   * Main currency of the wallet, the currency of the total. Undefined until loaded
   */
  main: { currency: string; rate: string; decimals: number } | undefined
}>()

const total = computed(() => {
  const main = props.main
  if (!main) {
    return ZERO_MONEY
  }
  return props.accounts.reduce(
    (sum, account) =>
      addMoney(
        sum,
        convertMoney(account.balance, rateInMain(account, main), main.rate),
      ),
    ZERO_MONEY,
  )
})
</script>

<template>
  <div class="w-full">
    <h2 class="text-muted text-lg">
      {{ $t('components.overviewTotal.title') }}
    </h2>
    <USkeleton
      v-if="!main || (loading && accounts.length === 0)"
      class="h-9 w-48"
    />
    <Money
      v-else
      :colored="false"
      :amount="total"
      :currency="main.currency"
      :decimals="main.decimals"
      class="text-highlighted font-header text-3xl"
    />
  </div>
</template>
