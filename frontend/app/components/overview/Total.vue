<script setup lang="ts">
import type { AccountWithBalance } from '~/composables/useWalletData'
import { formatMoney, moneyToNumber } from '~/lib/money'

const props = defineProps<{ accounts: AccountWithBalance[] }>()

const { locale } = useI18n()

// TODO: handle the fact that there can be many currencies
const total = computed(() =>
  formatMoney(
    props.accounts.reduce(
      (sum, account) => sum + moneyToNumber(account.balance),
      0,
    ),
    'CHF',
    locale.value,
  ),
)
</script>

<template>
  <div class="w-full">
    <h2 class="text-lg font-light">
      {{ $t('components.overviewTotal.title') }}
    </h2>
    <span class="text-3xl font-medium">{{ total }}</span>
  </div>
</template>
