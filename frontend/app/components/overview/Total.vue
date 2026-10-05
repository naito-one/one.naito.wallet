<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { formatMoney, moneyToNumber } from '~/lib/money'

const props = defineProps<{
  loading: boolean
  accounts: AccountWithBalance[]
}>()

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
    <h2 class="text-muted text-lg">
      {{ $t('components.overviewTotal.title') }}
    </h2>
    <USkeleton v-if="loading && accounts.length === 0" class="h-9 w-48" />
    <span v-else class="text-highlighted text-3xl font-bold">{{ total }}</span>
  </div>
</template>
