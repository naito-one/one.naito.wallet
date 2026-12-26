<script setup lang="ts">
import { DateTime } from 'luxon'
import {
  availableIn,
  itemsNeededFrom,
  shownPeriod,
  spentIn,
  spentRatio,
  type BudgetWithRules,
} from '~/lib/budgets'
import { cashFlowCategories, categorySubtree } from '~/lib/categories'
import { ZERO_MONEY } from '~/lib/money'
import {
  clearedRecordFilter,
  matchesBudgetFilter,
  recordFilterActive,
} from '~/lib/recordFilter'
import { matchesSearch } from '~/utils'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const main = useMainCurrency()
const { accounts, categories, categoriesById, labels, labelsById, queries } =
  useWalletData(walletId)
const {
  budgets,
  matcher,
  nameOf,
  queries: budgetQueries,
} = useWalletBudgets(walletId)

const now = useClock()

const periods = computed(
  () =>
    new Map(
      budgets.value.map((budget) => [
        budget.id,
        shownPeriod(budget, now.value),
      ]),
    ),
)

/**
 * Start of the records the shown periods and their carry need, and of the last 12 months the form averages
 */
// a timestamp, so the clock's ticks don't query the records again
const itemsFrom = computed(() =>
  budgets.value.reduce(
    (earliest, budget) => {
      const period = periods.value.get(budget.id)
      return period
        ? Math.min(earliest, itemsNeededFrom(budget, period).getTime())
        : earliest
    },
    DateTime.fromJSDate(now.value)
      .minus({ months: 12 })
      .startOf('day')
      .toMillis(),
  ),
)
const { records, queries: itemQueries } = useBudgetItems(
  walletId,
  () => new Date(itemsFrom.value),
)

const loading = useFirstSync(
  [
    'categories',
    'labels',
    'budgets',
    'budget_labels',
    'budget_amounts',
    'records',
    'record_labels',
  ],
  budgetQueries.budgets,
  budgetQueries.labels,
  budgetQueries.amounts,
  queries.categories,
  queries.labels,
  itemQueries.records,
)

const tab = useQueryParam('tab', 'active', ['active', 'ended'] as const)

function hasEnded(budget: BudgetWithRules) {
  return budget.endDate !== null && budget.endDate <= now.value
}

const inTab = computed(() =>
  budgets.value.filter(
    (budget) => hasEnded(budget) === (tab.value === 'ended'),
  ),
)

const KINDS = ['all', 'income', 'expense'] as const
const { filter, setFilter } = useListFilter(KINDS)
const sort = useQueryParam('sort', 'name', ['name', 'spent'] as const)

const kindItems = computed(() => [
  { value: 'all' as const, label: t('general.all') },
  ...(['income', 'expense'] as const).map((value) => ({
    value,
    label: t(`components.budgetFormModal.kinds.${value}`),
  })),
])

const sortItems = computed(() => [
  { value: 'name' as const, label: t('general.sorts.name') },
  {
    value: 'spent' as const,
    label: t('pages.wallets-walletId-budgets.sortSpent'),
  },
])

const rows = computed(() =>
  inTab.value.map((budget) => {
    const period = periods.value.get(budget.id)
    const spent = period
      ? spentIn(budget, matcher.value, records.value, period)
      : ZERO_MONEY
    const amount = period
      ? availableIn(budget, matcher.value, records.value, period)
      : ZERO_MONEY
    return {
      budget,
      name: nameOf(budget),
      period,
      spent,
      amount,
      ratio: spentRatio(spent, amount),
    }
  }),
)

const filterCategories = computed(() => cashFlowCategories(categories.value))

/**
 * Filtered categories with their children
 */
const filteredIds = computed(() =>
  categorySubtree(categories.value, filter.value.categoryIds),
)

const shown = computed(() =>
  rows.value
    .filter(
      (row) =>
        matchesBudgetFilter(row.budget, filter.value, filteredIds.value) &&
        matchesSearch(filter.value.text, [row.name]),
    )
    .sort(
      (one, other) =>
        (sort.value === 'name'
          ? one.name.localeCompare(other.name, locale.value)
          : other.ratio - one.ratio) ||
        one.budget.id.localeCompare(other.budget.id),
    ),
)

const tabItems = computed(() =>
  (['active', 'ended'] as const).map((value) => ({
    value,
    label: t(`general.tabs.${value}`),
  })),
)

const creating = ref(false)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-24 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-budgets.wallets-walletId-budgets') }}
    </h2>

    <UTabs
      color="secondary"
      :content="false"
      :model-value="tab"
      :items="tabItems"
      class="w-full"
      @update:model-value="tab = $event as 'active' | 'ended'"
    />

    <ul v-if="loading && shown.length === 0" class="w-full">
      <li class="p-2">
        <BudgetSkeleton />
      </li>
      <li class="p-2">
        <BudgetSkeleton />
      </li>
    </ul>

    <!-- the placeholders are as tall as one budget, so the page doesn't move when the list loads -->
    <p
      v-else-if="budgets.length === 0"
      class="text-muted flex h-18 w-full items-center justify-center text-center italic"
    >
      {{ $t('pages.wallets-walletId-budgets.empty') }}
    </p>

    <p
      v-else-if="inTab.length === 0"
      class="text-muted flex h-18 w-full items-center justify-center text-center italic"
    >
      {{ $t(`pages.wallets-walletId-budgets.emptyTab.${tab}`) }}
    </p>

    <p
      v-else-if="shown.length === 0"
      class="text-muted flex h-18 w-full items-center justify-center text-center italic"
    >
      {{ $t('pages.wallets-walletId-budgets.noMatch') }}
    </p>

    <ul v-if="main && shown.length" class="w-full">
      <li v-for="row of shown" :key="row.budget.id">
        <UTooltip arrow :text="$t('general.editBudget')">
          <ULink
            :to="`/wallets/${walletId}/budgets/${row.budget.id}`"
            class="hover:bg-elevated text-default block rounded-md p-2"
          >
            <BudgetItem
              :budget="row.budget"
              :name="row.name"
              :category="
                row.budget.categoryId
                  ? categoriesById.get(row.budget.categoryId)
                  : undefined
              "
              :labels="
                row.budget.labelIds.flatMap((id) => labelsById.get(id) ?? [])
              "
              :period="row.period"
              :spent="row.spent"
              :amount="row.amount"
              :currency="main.currency"
              :decimals="main.decimals"
              :now="now"
            />
          </ULink>
        </UTooltip>
      </li>
    </ul>

    <UTooltip
      arrow
      :text="$t('pages.wallets-walletId-budgets.createTooltip')"
      class="w-full"
    >
      <UButton block @click="creating = true">
        {{ $t('general.createBudget') }}
      </UButton>
    </UTooltip>

    <BudgetFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :budget="null"
      :categories="categories"
      :labels="labels"
      :records="records"
      :matcher="matcher"
      :currency="main?.currency ?? ''"
      :decimals="main?.decimals ?? 2"
    />
  </div>

  <FilterBar
    v-model:sort="sort"
    :kind="filter.kind"
    :text="filter.text"
    :kinds="kindItems"
    :sorts="sortItems"
    :clearable="recordFilterActive(filter)"
    @update:kind="setFilter({ kind: $event })"
    @update:text="setFilter({ text: $event })"
    @clear="setFilter(clearedRecordFilter())"
  >
    <template #drawer>
      <RecordFilter
        :accounts="accounts"
        :categories="filterCategories"
        :labels="labels"
        :filter="filter"
        :controls="['categories', 'labels']"
        @update="setFilter"
      />
    </template>
  </FilterBar>
</template>
