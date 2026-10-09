<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'

const props = defineProps<{
  walletId: string
  debts: schema.Debt[]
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

const editing = ref<schema.Record | null>(null)
const editingOpen = useTargetModal(editing)
</script>

<template>
  <ul class="w-full">
    <!-- a record of an account we don't hold has nothing to name it with, so it is left out -->
    <template v-for="record of records" :key="record.id">
      <li v-if="accountsById.get(record.accountId)">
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
      </li>
    </template>
  </ul>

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
