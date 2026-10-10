<script setup lang="ts">
import { and, desc, eq, getTableColumns, not } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { categorySubtree } from '~/lib/categories'
import {
  matchesRecordFilter,
  NO_LABELS,
  parseRecordFilter,
  recordFilterConditions,
  recordFilterQuery,
  recordQueryInputs,
  type RecordFilter,
} from '~/lib/recordFilter'

definePageMeta({
  layout: 'wallet',
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'records',
    'record_labels',
  ],
})

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, categories, labels, labelsByRecord } = useWalletData(walletId)
const { debts } = useWalletDebts(walletId)

/**
 * What the list is narrowed to, which lives in the URL and nowhere else, so the page is its own permalink
 */
const filter = computed(() => parseRecordFilter(route.query))

/**
 * Change some of the filter, which the URL then shows
 *
 * `replace` rather than `push`, so narrowing a list does not fill the history with a step for every control the user touched
 */
function setFilter(patch: Partial<RecordFilter>) {
  router.replace({ query: recordFilterQuery({ ...filter.value, ...patch }) })
}

/**
 * The span and the text the query is built from, which change only when they change themselves, so ticking an account does not reopen it
 */
const { range, text } = recordQueryInputs(() => filter.value)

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
          eq(schema.accounts.walletId, walletId.value),
          not(schema.records.deleted),
          recordFilterConditions(range.value, text.value),
        ),
      )
      .orderBy(desc(schema.records.datetime)),
  schema.records.id,
)

/**
 * The ids of the labels each record carries, which is what the label filter reads. The labels themselves are what the list shows, so both shapes are held
 */
const labelIdsByRecord = computed(
  () =>
    new Map(
      [...labelsByRecord.value].map(([recordId, labels]) => [
        recordId,
        new Set(labels.map((label) => label.id)),
      ]),
    ),
)

/**
 * The categories the filter names and everything under them, so picking a category brings what is filed below it
 */
const filteredCategories = computed(() =>
  categorySubtree(categories.value, filter.value.categoryIds),
)

// the accounts, the categories, the labels and the side of zero narrow what the query returned, so touching one of them reopens nothing
const shownRecords = computed(() =>
  (records.rows.value ?? []).filter((record) =>
    matchesRecordFilter(
      record,
      filter.value,
      filteredCategories.value,
      labelIdsByRecord.value.get(record.id) ?? NO_LABELS,
    ),
  ),
)

const loading = useFirstSync(['records', 'record_labels'], records)

const dates = computed(() => {
  const from = DateTime.fromJSDate(range.value.from).reconfigure({
    locale: locale.value,
  })
  // the end is exclusive, so the last moment it covers is the one before it
  const to = DateTime.fromJSDate(range.value.to)
    .minus({ millisecond: 1 })
    .reconfigure({ locale: locale.value })
  return `${from.toLocaleString()} - ${to.toLocaleString()}`
})
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-records.wallets-walletId-records') }}
    </h2>
    <span class="mb-4">{{ dates }}</span>

    <RecordFilter
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :filter="filter"
      @update="setFilter"
    />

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

    <RecordCreateButton
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
    />
  </div>
  <RecordSpanPicker
    :span-index="filter.spanIndex"
    :page="filter.page"
    @update:span-index="setFilter({ spanIndex: $event, page: 0 })"
    @update:page="setFilter({ page: $event })"
  />
</template>
