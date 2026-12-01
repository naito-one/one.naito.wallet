<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { moneyToNumber } from '~/lib/money'

const props = defineProps<{
  loading: boolean
  accounts: AccountWithBalance[]
  /**
   * Currency of the wallet and of the total. Undefined until loaded
   */
  currency: string | undefined
}>()

// TODO: handle accounts in other currencies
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
    <USkeleton
      v-if="!currency || (loading && accounts.length === 0)"
      class="h-9 w-48"
    />
    <Money
      v-else
      :colored="false"
      :amount="total"
      :currency="currency"
      class="text-highlighted font-header text-3xl"
    />
  </div>
</template>
