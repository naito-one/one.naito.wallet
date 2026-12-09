<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'

const props = defineProps<{
  walletId: string
  debts: DebtWithBalance[]
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  labelsByRecord: Map<string, schema.Label[]>
  records: schema.Record[]
}>()

const accountsById = computed(
  () => new Map(props.accounts.map((account) => [account.id, account])),
)
const categoriesById = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

// skip records of unknown accounts
const known = computed(() =>
  props.records.filter((record) => accountsById.value.has(record.accountId)),
)

const editing = ref<schema.Record | null>(null)
const editingOpen = useTargetModal(editing)
</script>

<template>
  <!-- 88 is the height of a record with a description -->
  <VirtualList
    v-slot="{ item: record }"
    :items="known"
    :key-of="(record) => record.id"
    :estimate-size="88"
  >
    <UTooltip arrow :text="$t('general.editRecord')">
      <button
        class="hover:bg-elevated w-full rounded-md p-2"
        @click="editing = record"
      >
        <RecordItem
          :record="record"
          :account="accountsById.get(record.accountId)!"
          :category="categoriesById.get(record.categoryId)"
          :labels="labelsByRecord.get(record.id) ?? []"
        />
      </button>
    </UTooltip>
  </VirtualList>

  <RecordFormModal
    v-model:open="editingOpen"
    :wallet-id="walletId"
    :debts="debts"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :record="editing"
    :record-labels="editing ? (labelsByRecord.get(editing.id) ?? []) : []"
  />
</template>
