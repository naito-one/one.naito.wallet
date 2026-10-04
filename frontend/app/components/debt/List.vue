<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'

defineProps<{
  walletId: string
  debts: DebtWithBalance[]
}>()
</script>

<template>
  <ul class="w-full">
    <li v-for="debt of debts" :key="debt.id">
      <ULink :to="`/wallets/${walletId}/debts/${debt.id}`" class="block py-2">
        <DebtItem :debt="debt" />
      </ULink>
    </li>
  </ul>
</template>
