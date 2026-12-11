<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'

defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  debts: DebtWithBalance[]
  /**
   * Account a new entry is booked on, or null for the first one
   */
  accountId?: string | null
}>()

const openForm = ref(false)
const sides = useInlineSides()

defineEmits<{ requiresAccount: [] }>()
</script>

<template>
  <IconButton
    :label="
      $t(
        accounts.length === 0
          ? 'general.requiresAccount'
          : 'components.recordCreateButton.open',
      )
    "
    :tooltip="{ content: { side: sides.start } }"
    square
    class="fixed inset-e-8 bottom-[calc(var(--fab-bottom,4.5rem)+var(--safe-bottom))] z-20 rounded-full p-5 shadow-lg print:hidden"
    :disabled="accounts.length === 0"
    @click="openForm = true"
    @pointerup="accounts.length === 0 ? $emit('requiresAccount') : undefined"
    icon="material-symbols:add-rounded"
    :ui="{ leadingIcon: 'size-5!' }"
  />

  <RecordFormModal
    v-model:open="openForm"
    :wallet-id="walletId"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :debts="debts"
    :account-id="accountId"
    :record="null"
    :record-labels="[]"
  />
</template>
