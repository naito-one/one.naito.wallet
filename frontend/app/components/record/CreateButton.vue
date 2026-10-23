<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'

defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  debts: schema.Debt[]
}>()

const openForm = ref(false)

defineEmits<{ requiresAccount: [] }>()
</script>

<template>
  <IconButton
    :label="
      $t(
        `components.recordCreateButton.${accounts.length === 0 ? 'requiresAccount' : 'open'}`,
      )
    "
    :tooltip="{ content: { side: 'left' } }"
    square
    class="fixed right-8 bottom-16 rounded-full p-5 shadow-lg print:hidden"
    :disabled="accounts.length === 0"
    @click="openForm = true"
    @pointerup="accounts.length === 0 ? $emit('requiresAccount') : undefined"
  >
    <UIcon class="text-lg" name="material-symbols:add-rounded" />
  </IconButton>

  <RecordFormModal
    v-model:open="openForm"
    :wallet-id="walletId"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :debts="debts"
    :record="null"
    :record-labels="[]"
  />
</template>
