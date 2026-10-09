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

// one button and one form: whether the entry is income, an expense or a transfer is a control inside it
const openForm = ref(false)
</script>

<template>
  <ul class="fixed right-8 bottom-16 flex items-end gap-4 print:hidden">
    <li>
      <IconButton
        :label="$t('components.recordCreateButton.open')"
        :tooltip="{ content: { side: 'left' } }"
        square
        class="rounded-full p-5 shadow-lg"
        @click="openForm = true"
      >
        <UIcon class="text-lg" name="material-symbols:add-rounded" />
      </IconButton>
    </li>
  </ul>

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
