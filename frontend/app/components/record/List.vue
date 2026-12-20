<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { and, eq, isNotNull, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import { shareTotal } from '~/lib/debts'
import type { Money } from '~/lib/money'
import { loadSharedRecord } from '~/lib/records'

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

// names of the wallets this device holds, shown on transfers to another wallet
const wallets = liveIncrementalQuery(
  db
    .select({ id: schema.wallets.id, name: schema.wallets.name })
    .from(schema.wallets)
    .where(not(schema.wallets.deleted)),
  schema.wallets.id,
)
const walletNames = computed(
  () => new Map((wallets.rows.value ?? []).map((w) => [w.id, w.name])),
)

// every live debt share of the wallet, to show the full amount of the records they came from
const shares = liveIncrementalQuery(
  () =>
    db
      .select({
        id: schema.records.id,
        shareOf: schema.records.shareOf,
        accountId: schema.records.accountId,
        value: schema.records.value,
      })
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, props.walletId),
          isNotNull(schema.records.shareOf),
          not(schema.records.deleted),
        ),
      ),
  schema.records.id,
)

/**
 * Shares of each split record, by record id
 */
const sharesByRecord = computed(() => {
  const byRecord = new Map<string, { accountId: string; value: Money }[]>()
  for (const share of shares.rows.value ?? []) {
    const held = byRecord.get(share.shareOf!) ?? []
    held.push(share)
    byRecord.set(share.shareOf!, held)
  }
  return byRecord
})

/**
 * Get the full amount of a split record, or undefined when it isn't split
 */
function total(record: schema.Record): Money | undefined {
  // a share is always on the account of its record. We ignore a share on another account
  const values = (sharesByRecord.value.get(record.id) ?? [])
    .filter((share) => share.accountId === record.accountId)
    .map((share) => share.value)
  return values.length > 0 ? shareTotal(record.value, values) : undefined
}

const editing = ref<schema.Record | null>(null)
const editingOpen = useTargetModal(editing)

/**
 * Open the form of a record. A debt share opens the form of the record it was taken from. That form edits every share of the record
 */
async function edit(record: schema.Record) {
  editing.value = (await loadSharedRecord(record)) ?? record
}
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
        @click="edit(record)"
      >
        <RecordItem
          :record="record"
          :account="accountsById.get(record.accountId)!"
          :category="categoriesById.get(record.categoryId)"
          :labels="labelsByRecord.get(record.id) ?? []"
          :total="total(record)"
          :peer-wallet="
            record.peerWalletId
              ? walletNames.get(record.peerWalletId)
              : undefined
          "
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
