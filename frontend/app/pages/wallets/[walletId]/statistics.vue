<script setup lang="ts">
import { DateTime } from 'luxon'
import type { StatisticsRecord } from '~/lib/statistics'
import { runAfterRedraw } from '~/utils'
import {
  clearedRecordFilter,
  parseRecordFilter,
  recordFilterActive,
  spanShowsFields,
  recordFilterQuery,
  type RecordFilter,
  type RecordFilterControl,
} from '~/lib/recordFilter'
import type { TabsItem } from '@nuxt/ui'
import { ADJUSTMENTS, TRANSFERS } from '~/lib/categories'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

/**
 * The page's tabs, in display order. The first one opens by default
 */
const TABS = [
  'expenses',
  'balance',
  'projections',
  'cashFlow',
  'reports',
] as const

type Tab = (typeof TABS)[number]

const icons: Record<Tab, string> = {
  balance: 'material-symbols:timeline',
  projections: 'material-symbols:grouped-bar-chart-rounded',
  cashFlow: 'material-symbols:monitoring-rounded',
  expenses: 'material-symbols:donut-large-rounded',
  reports: 'material-symbols:table-chart-outline',
}

/**
 * The filters each tab shows. Only those its charts use
 *
 * No tab filters by kind, because every chart splits income from expenses itself
 */
const CONTROLS: Record<Tab, RecordFilterControl[]> = {
  balance: ['accounts'],
  projections: ['accounts', 'categories'],
  cashFlow: ['text', 'accounts', 'categories', 'labels'],
  // the pie picks a category or a label instead
  expenses: ['text', 'accounts'],
  reports: ['text', 'accounts', 'categories', 'labels'],
}

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

/**
 * Parsed filters from the route's query params
 */
const filter = computed(() => parseRecordFilter(route.query))

const tab = computed<Tab>(() => {
  const asked = route.query.tab
  return TABS.find((one) => one === asked) ?? TABS[0]
})

/**
 * Tab the tab bar has painted. Its queries start only then, so they don't freeze the tab bar's transition
 */
const paintedTab = ref<Tab>(tab.value)

watch(tab, async () => {
  await runAfterRedraw()
  paintedTab.value = tab.value
})

/**
 * Update some of the filters or the tab in the route's query params
 *
 * Replaces the history entry, so each control the user touches doesn't add one
 */
function setQuery(patch: Partial<RecordFilter>, next: Tab = tab.value) {
  router.replace({
    query: { ...recordFilterQuery({ ...filter.value, ...patch }), tab: next },
  })
}

/**
 * Filters the painted tab shows. The route still keeps the filters of the other tabs
 */
const applied = computed<RecordFilter>(() => {
  const controls = CONTROLS[paintedTab.value]
  return {
    ...filter.value,
    text: controls.includes('text') ? filter.value.text : '',
    accountIds: controls.includes('accounts') ? filter.value.accountIds : [],
    categoryIds: controls.includes('categories')
      ? filter.value.categoryIds
      : [],
    labelIds: controls.includes('labels') ? filter.value.labelIds : [],
    kind: controls.includes('kind') ? filter.value.kind : 'all',
  }
})

/**
 * Returns true if we need the record labels. Only the label filter and the expenses-by-label chart do, and the query is expensive
 */
const labelsWanted = computed(
  () =>
    CONTROLS[paintedTab.value].includes('labels') ||
    paintedTab.value === 'expenses',
)

const { view, settling, detailIds } = useStatisticsView(
  walletId,
  () => applied.value,
  labelsWanted,
)

// the statistics leave transfers and adjustments out, so filtering by them would only show an empty chart
const filterCategories = computed(() =>
  view.value.categories.filter(
    (category) => category.key !== TRANSFERS && category.key !== ADJUSTMENTS,
  ),
)

/**
 * Tab whose content is mounted. Follows `paintedTab` once its queries have answered
 */
// switching in the same render as the rebuilt view, so the new tab's charts draw once
const shownTab = computed<Tab>((previous) =>
  previous && settling.value ? previous : paintedTab.value,
)

const { debts } = useWalletDebts(walletId)

/**
 * Labels of each shown record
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
 * Get the full rows of the given records, in the same order
 */
function ordered(records: StatisticsRecord[]) {
  const byId = new Map(view.value.details.map((record) => [record.id, record]))
  return records.flatMap((record) => {
    const full = byId.get(record.id)
    return full ? [full] : []
  })
}

const tabItems = computed(() =>
  TABS.map(
    (one) =>
      ({
        value: one,
        icon: icons[one],
        label: t(`pages.wallets-walletId-statistics.tabs.${one}`),
      }) satisfies TabsItem,
  ),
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
    class="flex w-full grow flex-col items-center p-3 pt-0! pb-24 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <ScrollTabs
      color="secondary"
      :model-value="tab"
      :items="tabItems"
      class="mb-2 w-full"
      @update:model-value="setQuery({}, $event as Tab)"
    />
    <span class="mb-4">{{ dates }}</span>

    <!-- charts wait for the data, so they draw once instead of drawing empty and then again -->
    <USkeleton v-if="view.loading" class="h-64 w-full" />

    <!-- only the shown tab is mounted, so the projections only read planned payments when opened -->
    <StatisticsBalance v-else-if="shownTab === 'balance'" :view="view" />

    <StatisticsProjections
      v-else-if="shownTab === 'projections'"
      :view="view"
      :filter="applied"
      :wallet-id="walletId"
    />

    <StatisticsCashFlow v-else-if="shownTab === 'cashFlow'" :view="view" />

    <StatisticsExpenses
      v-else-if="shownTab === 'expenses'"
      v-model:detail-ids="detailIds"
      :view="view"
      :filter="applied"
      :wallet-id="walletId"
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
  <!-- a tab whose charts ignore the text has no search box -->
  <FilterBar
    :text="CONTROLS[tab].includes('text') ? filter.text : undefined"
    :placeholder="t('general.searchRecords')"
    :clearable="recordFilterActive(filter)"
    :span-crowded="spanShowsFields(filter)"
    @update:text="setQuery({ text: $event })"
    @clear="setQuery(clearedRecordFilter())"
  >
    <template #span="{ collapsed, expand }">
      <RecordSpanPicker
        :filter="filter"
        :collapsed="collapsed"
        @update="setQuery($event)"
        @expand="expand"
      />
    </template>
    <template #drawer>
      <RecordFilter
        :accounts="view.allAccounts"
        :categories="filterCategories"
        :labels="view.labels"
        :filter="filter"
        :controls="CONTROLS[tab]"
        @update="setQuery($event)"
      />
    </template>
  </FilterBar>
</template>
