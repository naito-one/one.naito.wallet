<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  lte,
  not,
  sql,
} from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'

const props = defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  labelsByRecord: Map<string, schema.Label[]>
  debts: DebtWithBalance[]
  /**
   * Ids of the accounts to show records of. Empty means every account
   */
  shown: Set<string>
}>()

const { locale } = useI18n()

const filters = [
  { days: 7 },
  { days: 30 },
  { weeks: 12 },
  { months: 6 },
  { years: 1 },
  { years: 5 },
].map((span) => Duration.fromObject(span))

const filter = ref(1)

const filterItems = computed(() =>
  filters.map((span, index) => ({
    value: index,
    label: span.reconfigure({ locale: locale.value }).toHuman(),
  })),
)

const since = computed(() =>
  DateTime.now().minus(filters[filter.value]!).toJSDate(),
)

// every account of the wallet, filtered in memory, so toggling an account runs no query
const records = liveIncrementalQuery(
  () =>
    db
      .select(getTableColumns(schema.records))
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, props.walletId),
          not(schema.accounts.deleted),
          not(schema.records.deleted),
          gte(schema.records.datetime, since.value),
          lte(schema.records.datetime, sql`now()`),
        ),
      )
      // the two sides of a transfer share their datetime. The outgoing side goes first, so the order never changes between queries
      .orderBy(
        desc(schema.records.datetime),
        asc(schema.records.value),
        asc(schema.records.id),
      ),
  schema.records.id,
)

const shownRecords = computed(() => {
  const rows = records.rows.value ?? []
  return props.shown.size === 0
    ? rows
    : rows.filter((record) => props.shown.has(record.accountId))
})

const loading = useFirstSync(['records', 'record_labels'], records)
</script>

<template>
  <div class="flex w-full items-center justify-between gap-4">
    <h2 class="text-lg font-medium">
      {{ $t('components.overviewRecords.title') }}
    </h2>
    <TouchSelect
      v-model="filter"
      :items="filterItems"
      :aria-label="$t('components.overviewRecords.span')"
      :content="{
        position: 'item-aligned',
      }"
      class="w-32"
    />
  </div>

  <ul v-if="loading && shownRecords.length === 0" class="w-full">
    <li class="p-2">
      <RecordSkeleton />
    </li>
    <li class="p-2">
      <RecordSkeleton />
    </li>
    <li class="p-2">
      <RecordSkeleton />
    </li>
  </ul>

  <RecordList
    :wallet-id="walletId"
    :debts="debts"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :labels-by-record="labelsByRecord"
    :records="shownRecords"
  />

  <p
    v-if="!loading && shownRecords.length === 0"
    class="text-muted text-center italic"
  >
    {{ $t('general.noRecords') }}
  </p>
</template>
