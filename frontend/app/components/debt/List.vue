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
      <UTooltip arrow :text="$t('general.editDebt')">
        <ULink
          data-tip="debt-item"
          :to="`/wallets/${walletId}/debts/${debt.id}`"
          class="hover:bg-elevated text-default block p-2"
        >
          <DebtItem :debt="debt" />
        </ULink>
      </UTooltip>
    </li>
  </ul>
</template>
