<script setup lang="ts">
import { and, asc, desc, eq, getTableColumns, not } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { categorySubtree, TRANSFERS } from '~/lib/categories'
import {
  importResult,
  missingFilter,
  OUTSIDE_FILTER,
} from '~/lib/import/result'
import {
  clearedRecordFilter,
  matchesRecordFilter,
  NO_LABELS,
  parseRecordFilter,
  recordFilterActive,
  recordFilterConditions,
  recordFilterQuery,
  recordQueryInputs,
  type RecordFilter,
} from '~/lib/recordFilter'
import { SPANS } from '~/lib/spans'
import type { WalletItem } from '~/lib/walletItem'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const { accounts, categories, labels, labelsByRecord } = useWalletData(walletId)
const { debts } = useWalletDebts(walletId)
const { items, keptOffline } = useWalletItems(t('pages.index.sharedWallet'))

const exporting = ref<WalletItem | null>(null)

function openExport() {
  exporting.value =
    items.value?.find((one) => one.wallet.id === walletId.value) ?? null
}

/**
 * Parsed filters from the route's query params
 */
// the records page is the one place offering all time, so a filtered export can cover every record
const filter = computed(() => parseRecordFilter(route.query, true))

/**
 * Update some of the filters in the route's query params
 *
 * Replaces the history entry, so each control the user touches doesn't add one
 */
function setFilter(patch: Partial<RecordFilter>) {
  router.replace({ query: recordFilterQuery({ ...filter.value, ...patch }) })
}

/**
 * The date range and the search text of the query. Stable, so changing another filter doesn't rerun it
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
          not(schema.accounts.deleted),
          not(schema.records.deleted),
          recordFilterConditions(range.value, text.value),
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

/**
 * Label ids of each record, for the label filter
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

const filterContext = computed(() => ({
  categoryIds: categorySubtree(categories.value, filter.value.categoryIds),
  transfersId: categories.value.find((category) => category.key === TRANSFERS)
    ?.id,
}))

// these filters apply to the query's result, so changing them doesn't rerun it
const shownRecords = computed(() =>
  (records.rows.value ?? []).filter((record) =>
    matchesRecordFilter(
      record,
      filter.value,
      filterContext.value,
      labelIdsByRecord.value.get(record.id) ?? NO_LABELS,
    ),
  ),
)

const loading = useFirstSync(['records', 'record_labels'], records)

const dates = computed(() => {
  if (SPANS[filter.value.spanIndex]!.type === 'all') {
    return t('pages.wallets-walletId-records.allTime')
  }
  const from = DateTime.fromJSDate(range.value.from).reconfigure({
    locale: locale.value,
  })
  // the end is exclusive, so the last moment it covers is the one before it
  const to = DateTime.fromJSDate(range.value.to)
    .minus({ millisecond: 1 })
    .reconfigure({ locale: locale.value })
  return `${from.toLocaleString()} - ${to.toLocaleString()}`
})

// what the import that brought the user here wrote, until they dismiss it
const imported = computed(() =>
  importResult.value?.walletId === walletId.value ? importResult.value : null,
)

const importedText = computed(() => {
  const result = imported.value
  if (!result) {
    return ''
  }
  const page = 'pages.wallets-walletId-records'
  return [
    result.missing > 0 ? t(`${page}.importedMissing`, result.missing) : '',
    result.outside > 0 ? t(`${page}.importedOutside`, result.outside) : '',
  ]
    .filter(Boolean)
    .join(' ')
})

function dismissImported() {
  importResult.value = null
}

// a button for each kind of imported record to check, in the order the page first filters on
const importedActions = computed(() => {
  const result = imported.value
  if (!result) {
    return []
  }
  const page = 'pages.wallets-walletId-records'
  const button = {
    color: 'neutral' as const,
    variant: 'outline' as const,
    size: 'md' as const,
  }
  return [
    ...(result.missing > 0
      ? [
          {
            ...button,
            label: t(`${page}.showMissing`),
            onClick: () => setFilter(missingFilter(result)),
          },
        ]
      : []),
    ...(result.outside > 0
      ? [
          {
            ...button,
            label: t(`${page}.showOutside`),
            onClick: () => setFilter(OUTSIDE_FILTER),
          },
        ]
      : []),
  ]
})
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-3 pt-0! pb-24 [--fab-bottom:6rem] sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-records.wallets-walletId-records') }}
    </h2>
    <span class="mb-4">{{ dates }}</span>

    <UAlert
      v-if="imported"
      color="success"
      variant="solid"
      icon="material-symbols:check-circle-outline-rounded"
      close
      class="mb-4"
      :title="$t('pages.wallets-walletId-records.imported', imported.imported)"
      :description="importedText || undefined"
      :actions="importedActions"
      @update:open="dismissImported()"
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
  <FilterBar
    :text="filter.text"
    :placeholder="t('general.searchRecords')"
    :clearable="recordFilterActive(filter)"
    @update:text="setFilter({ text: $event })"
    @clear="setFilter(clearedRecordFilter())"
  >
    <template #span="{ collapsed, expand }">
      <RecordSpanPicker
        all-time
        :filter="filter"
        :collapsed="collapsed"
        @update="setFilter"
        @expand="expand"
      />
    </template>
    <template #drawer>
      <RecordFilter
        :accounts="accounts"
        :categories="categories"
        :labels="labels"
        :filter="filter"
        :controls="['kind', 'accounts', 'categories', 'labels']"
        outside
        @update="setFilter"
      />
      <UButton
        block
        color="neutral"
        variant="soft"
        icon="material-symbols:download-rounded"
        class="mt-3"
        :loading="!items"
        @click="openExport"
      >
        {{ $t('pages.wallets-walletId-records.export') }}
      </UButton>
    </template>
  </FilterBar>
  <WalletExportModal
    v-model="exporting"
    :filter="filter"
    :kept-offline="keptOffline.has(walletId)"
  />
</template>
