<script setup lang="ts">
import { DateTime } from 'luxon'
import type { StatisticsRecord } from '~/lib/statistics'
import {
  parseRecordFilter,
  recordFilterQuery,
  type RecordFilter,
  type RecordFilterControl,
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
    'planned',
    'planned_labels',
    'planned_entries',
  ],
})

/**
 * The tabs of the page, in the order they are shown
 */
const TABS = [
  'balance',
  'projections',
  'cashFlow',
  'expenses',
  'reports',
] as const

type Tab = (typeof TABS)[number]

/**
 * The controls each tab shows, which are the ones its charts read: nothing on screen narrows something the user cannot see, and nothing the user sees narrows nothing
 *
 * No tab offers the side of zero, since every chart of the page splits income from expenses itself
 */
const CONTROLS: Record<Tab, RecordFilterControl[]> = {
  balance: ['accounts'],
  projections: ['accounts', 'categories'],
  cashFlow: ['text', 'accounts', 'categories', 'labels'],
  expenses: ['text', 'accounts', 'categories', 'labels'],
  reports: ['text', 'accounts', 'categories', 'labels'],
}

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

/**
 * What the page is narrowed to, which lives in the URL and nowhere else, so the page is its own permalink
 */
const filter = computed(() => parseRecordFilter(route.query))

const tab = computed<Tab>(() => {
  const asked = route.query.tab
  return TABS.find((one) => one === asked) ?? 'balance'
})

/**
 * Change some of the filter or the tab, which the URL then shows
 *
 * `replace` rather than `push`, so narrowing the page does not fill the history with a step for every control the user touched
 */
function setQuery(patch: Partial<RecordFilter>, next: Tab = tab.value) {
  router.replace({
    query: { ...recordFilterQuery({ ...filter.value, ...patch }), tab: next },
  })
}

/**
 * Whether the label links are read, which only the label filter and the expenses-by-label chart need and which is a query of its own because it costs about as much as every other narrowing together
 */
const labelsWanted = computed(
  () =>
    CONTROLS[tab.value].includes('labels') || filter.value.labelIds.length > 0,
)

const { view, detailIds } = useStatisticsView(
  walletId,
  () => filter.value,
  labelsWanted,
)

const { debts } = useWalletDebts(walletId)

/**
 * The labels each shown record carries, which is what a record in a list shows
 */
const labelsByRecord = computed(() => {
  const byId = new Map(view.value.labels.map((label) => [label.id, label]))
  return new Map(
    [...view.value.labelIdsByRecord].map(([recordId, ids]) => [
      recordId,
      [...ids].flatMap((id) => {
        const label = byId.get(id)
        return label ? [label] : []
      }),
    ]),
  )
})

/**
 * The rows read in full, in the order the chart that asked for them named
 */
function ordered(records: StatisticsRecord[]) {
  const byId = new Map(view.value.details.map((record) => [record.id, record]))
  return records.flatMap((record) => {
    const full = byId.get(record.id)
    return full ? [full] : []
  })
}

const tabItems = computed(() =>
  TABS.map((one) => ({
    value: one,
    label: t(`pages.wallets-walletId-statistics.tabs.${one}`),
  })),
)

const dates = computed(() => {
  const from = DateTime.fromJSDate(view.value.range.from).reconfigure({
    locale: locale.value,
  })
  // the end is exclusive, so the last moment it covers is the one before it
  const to = DateTime.fromJSDate(view.value.range.to)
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
      {{ $t('pages.wallets-walletId-statistics.wallets-walletId-statistics') }}
    </h2>
    <span class="mb-4">{{ dates }}</span>

    <RecordFilter
      :accounts="view.allAccounts"
      :categories="view.categories"
      :labels="view.labels"
      :filter="filter"
      :controls="CONTROLS[tab]"
      @update="setQuery($event)"
    />

    <UTabs
      color="secondary"
      :content="false"
      :model-value="tab"
      :items="tabItems"
      class="mb-6 w-full"
      @update:model-value="setQuery({}, $event as Tab)"
    />

    <!-- only the tab on screen is mounted, so the planned payments of the projections are read when the user asks for them and not before -->
    <StatisticsBalance v-if="tab === 'balance'" :view="view" />

    <StatisticsProjections
      v-else-if="tab === 'projections'"
      :view="view"
      :filter="filter"
      :wallet-id="walletId"
    />

    <StatisticsCashFlow v-else-if="tab === 'cashFlow'" :view="view" />

    <StatisticsExpenses
      v-else-if="tab === 'expenses'"
      v-model:detail-ids="detailIds"
      :view="view"
    >
      <template #highest="{ records }">
        <RecordList
          :wallet-id="walletId"
          :debts="debts"
          :accounts="view.allAccounts"
          :categories="view.categories"
          :labels="view.labels"
          :labels-by-record="labelsByRecord"
          :records="ordered(records)"
        />
      </template>
    </StatisticsExpenses>

    <StatisticsReports v-else :view="view" />
  </div>
  <RecordSpanPicker
    :span-index="filter.spanIndex"
    :page="filter.page"
    @update:span-index="setQuery({ spanIndex: $event, page: 0 })"
    @update:page="setQuery({ page: $event })"
  />
</template>
