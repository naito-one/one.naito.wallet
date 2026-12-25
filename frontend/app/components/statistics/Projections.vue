<script setup lang="ts">
import {
  amountWithin,
  budgetPeriods,
  budgetRemainders,
  itemsNeededFrom,
  periodAt,
  type BudgetSegment,
  type BudgetWithRules,
} from '~/lib/budgets'
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  lighter,
  type ChartConfiguration,
} from '~/lib/chart'
import {
  ADJUSTMENTS,
  categoryAncestors,
  categorySubtree,
  TRANSFERS,
} from '~/lib/categories'
import {
  addMoney,
  moneySign,
  moneyToNumber,
  subtractMoney,
  type Money,
} from '~/lib/money'
import type { RecordFilter } from '~/lib/recordFilter'
import { distinctChartColors } from '~/utils'
import { bucketsOf, type Range } from '~/lib/spans'
import { bucketOf, projectedBalance } from '~/lib/statistics'
import type { ProjectedItem } from '~/composables/useBudgetItems'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{
  view: StatisticsView
  filter: RecordFilter
  walletId: string
}>()

/**
 * Share of white mixed into a category's colour for what its budgets still expect
 */
const REMAINDER_LIGHTNESS = 0.5

const { t, locale } = useI18n()
const numberLocale = useNumberLocale()
const now = useClock()

const {
  budgets,
  matcher,
  nameOf,
  queries: budgetQueries,
} = useWalletBudgets(() => props.walletId)

/**
 * Time the charts cover: from now, or from the start of the period ahead if it is already over, to its end
 */
const span = computed<Range>(() => ({
  from: props.view.next.from < now.value ? props.view.next.from : now.value,
  to: props.view.next.to,
}))

const buckets = computed(() => bucketsOf(span.value, props.view.unit))

/**
 * Period of each budget running now
 */
const running = computed(
  () =>
    new Map(
      budgets.value.flatMap((budget) => {
        const period = periodAt(budget, now.value)
        return period ? [[budget.id, period] as const] : []
      }),
    ),
)

// a timestamp, so the clock's ticks don't query the records again
const itemsFrom = computed(() =>
  budgets.value.reduce((earliest, budget) => {
    const period = running.value.get(budget.id)
    return period
      ? Math.min(earliest, itemsNeededFrom(budget, period).getTime())
      : earliest
  }, buckets.value[0]?.getTime() ?? span.value.from.getTime()),
)

const {
  records: queriedRecords,
  occurrences: occurrencesUntil,
  queries: itemQueries,
} = useBudgetItems(
  () => props.walletId,
  () => new Date(itemsFrom.value),
)

/**
 * True while the records query runs again, such as when the budgets arrive and need older records. Its rows still start where the previous query did
 */
const settling = computed(
  () =>
    itemQueries.records.pending.value || itemQueries.recordLabels.pending.value,
)

// keep the previous records until the query has answered, so the charts draw once instead of once per query
const records = computed<ProjectedItem[] | undefined>((previous) =>
  settling.value ? previous : queriedRecords.value,
)

// every query the occurrences and budgets read, so the charts draw once with every payment
const syncing = useFirstSync(
  [
    'planned',
    'planned_shares',
    'planned_entries',
    'planned_labels',
    'records',
    'record_labels',
    'budgets',
    'budget_labels',
    'budget_amounts',
  ],
  itemQueries.planned,
  itemQueries.shares,
  itemQueries.entries,
  itemQueries.plannedRecords,
  itemQueries.plannedLabels,
  itemQueries.records,
  itemQueries.recordLabels,
  budgetQueries.budgets,
  budgetQueries.labels,
  budgetQueries.amounts,
)
const loading = computed(() => syncing.value || !records.value)

/**
 * Planned occurrences until the end of every budget period the window reaches. A budget subtracts all of them from what it still expects, even those after the window
 */
const occurrences = computed(() => {
  const until = budgets.value.reduce((latest, budget) => {
    const last = budgetPeriods(budget, now.value, span.value.to).at(-1)
    return last && last.to > latest ? last.to : latest
  }, span.value.to)
  return occurrencesUntil(until, now.value)
})

/**
 * Categories in the filter, and their descendants
 */
const filteredCategories = computed(() =>
  categorySubtree(props.view.categories, props.filter.categoryIds),
)

/**
 * Returns true if the item belongs to the filtered accounts and categories
 */
function inFilter(item: ProjectedItem) {
  return (
    (props.filter.accountIds.length === 0 ||
      props.filter.accountIds.includes(item.accountId)) &&
    (filteredCategories.value.size === 0 ||
      filteredCategories.value.has(item.categoryId))
  )
}

/**
 * Returns true if the item is income or an expense, rather than money moving between accounts or a correction
 */
function isCashFlow(item: ProjectedItem) {
  return item.categoryKey !== TRANSFERS && item.categoryKey !== ADJUSTMENTS
}

/**
 * Budgets whose remainder the charts show. A budget has no account, so we show none under an account filter. Under a category filter, we show only the budgets whose category is in it
 */
const shownBudgets = computed(() => {
  if (props.filter.accountIds.length > 0) {
    return []
  }
  return budgets.value.filter(
    (budget) =>
      filteredCategories.value.size === 0 ||
      (budget.categoryId !== null &&
        filteredCategories.value.has(budget.categoryId)),
  )
})

/**
 * What each shown budget still expects from now to the end of the window. We work it out over every budget and every item
 */
const remainders = computed(() => {
  const shown = new Set(shownBudgets.value.map((budget) => budget.id))
  if (shown.size === 0) {
    return []
  }
  return budgetRemainders(
    budgets.value,
    matcher.value,
    [...(records.value ?? []), ...occurrences.value],
    now.value,
    span.value.to,
  ).filter((segment) => shown.has(segment.budgetId))
})

/**
 * Returns true if a running budget counts the record. Such a record uses up the budget, so we draw it in full
 */
function inRunningBudget(item: ProjectedItem) {
  return budgets.value.some((budget) => {
    const period = running.value.get(budget.id)
    return (
      period !== undefined &&
      item.datetime >= period.from &&
      matcher.value.matches(budget, item)
    )
  })
}

/**
 * Records from the first bucket on and planned occurrences, in the filter
 */
const inSpan = computed(() => {
  const start = buckets.value[0] ?? span.value.from
  return [...(records.value ?? []), ...occurrences.value].filter(
    (item) =>
      item.datetime >= start && item.datetime < span.value.to && inFilter(item),
  )
})

/**
 * Income and expenses the payments chart draws
 *
 * `recorded` holds the records before now that no running budget counts. We draw them only for context
 */
const drawn = computed(() => {
  const counted: ProjectedItem[] = []
  const recorded: ProjectedItem[] = []
  for (const item of inSpan.value) {
    if (!isCashFlow(item)) {
      continue
    }
    if (item.datetime >= now.value || inRunningBudget(item)) {
      counted.push(item)
    } else {
      recorded.push(item)
    }
  }
  return { counted, recorded }
})

/**
 * Get each bucket's total of the items, as positive amounts
 */
function bucketTotals(items: ProjectedItem[]): number[] {
  const totals = buckets.value.map(() => 0)
  for (const item of items) {
    const index = bucketOf(item.datetime, buckets.value)
    if (index >= 0) {
      totals[index]! += Math.abs(moneyToNumber(item.value))
    }
  }
  return totals
}

/**
 * Get each bucket's part of a budget's remainders, as positive amounts
 */
function bucketRemainders(segments: BudgetSegment[]): number[] {
  return buckets.value.map((from, index) => {
    const range = { from, to: buckets.value[index + 1] ?? span.value.to }
    return segments.reduce(
      (sum, segment) =>
        sum + Math.abs(moneyToNumber(amountWithin(segment, range))),
      0,
    )
  })
}

function categoryColor(id: string | null) {
  return (
    (id && props.view.categoriesById.get(id)?.color) || CHART_COLORS.earlier
  )
}

function categoryName(id: string) {
  return props.view.categoriesById.get(id)?.name ?? t('general.unknownCategory')
}

/**
 * Get the top-level category containing the given category
 */
function rootOf(categoryId: string): string {
  return (
    categoryAncestors(props.view.categoriesById, categoryId).at(-1)?.id ??
    categoryId
  )
}

/**
 * Bars of the items of each category, income and expenses in their own stacks
 *
 * @param shownAs Category whose bar draws the items of the given category
 */
function categoryBars(
  items: ProjectedItem[],
  label: (name: string) => string,
  shownAs: (categoryId: string) => string,
) {
  const groups = new Map<string, ProjectedItem[]>()
  for (const item of items) {
    const key = `${moneySign(item.value) > 0 ? 'income' : 'expense'}:${shownAs(item.categoryId)}`
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups].map(([key, group]) => {
    const [stack, categoryId] = key.split(':') as [string, string]
    return {
      label: label(categoryName(categoryId)),
      stack,
      backgroundColor: categoryColor(categoryId),
      data: bucketTotals(group),
    }
  })
}

function budgetBars() {
  const byBudget = new Map<string, BudgetSegment[]>()
  for (const segment of remainders.value) {
    byBudget.set(segment.budgetId, [
      ...(byBudget.get(segment.budgetId) ?? []),
      segment,
    ])
  }
  return shownBudgets.value.flatMap((budget: BudgetWithRules) => {
    const segments = byBudget.get(budget.id)
    if (!segments) {
      return []
    }
    return [
      {
        label: t('components.statisticsProjections.remaining', {
          name: nameOf(budget),
        }),
        stack: budget.income ? 'income' : 'expense',
        backgroundColor: lighter(
          budget.categoryId
            ? categoryColor(budget.categoryId)
            : budget.income
              ? CHART_COLORS.income
              : CHART_COLORS.expense,
          REMAINDER_LIGHTNESS,
        ),
        data: bucketRemainders(segments),
      },
    ]
  })
}

/**
 * Get the bars of the payments charts. Bars of the same colour, such as subcategories, each get a slightly different shade
 *
 * @param shownAs Category whose bar draws the items of the given category
 */
function paymentBars(shownAs: (categoryId: string) => string) {
  const listed = [
    ...categoryBars(drawn.value.counted, (name) => name, shownAs),
    ...budgetBars(),
    ...categoryBars(
      drawn.value.recorded,
      (name) => t('components.statisticsProjections.recorded', { name }),
      shownAs,
    ),
  ]
  const colors = distinctChartColors(listed.map((bar) => bar.backgroundColor))
  return listed.map((bar, index) => ({
    ...bar,
    backgroundColor: colors[index]!,
  }))
}

/**
 * Bars of each category, drawn when the user opens a bucket
 */
const bars = computed(() => paymentBars((categoryId) => categoryId))

/**
 * Bars of each top-level category, drawn over every bucket
 */
const rootBars = computed(() => paymentBars(rootOf))

/**
 * Income less expenses of each bucket, over everything the bars draw
 */
const net = computed(() =>
  buckets.value.map((_, index) =>
    bars.value.reduce(
      (sum, bar) =>
        sum + (bar.stack === 'income' ? 1 : -1) * (bar.data[index] ?? 0),
      0,
    ),
  ),
)

/**
 * Income and expenses per bucket, side by side and stacked by category, with the net as a line
 */
const payments = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: bucketLabels(buckets.value, props.view.unit, locale.value),
    datasets: [
      {
        type: 'line' as const,
        label: t('components.statisticsProjections.net'),
        data: net.value,
        borderColor: CHART_COLORS.net,
        tension: 0.2,
      },
      ...rootBars.value,
    ],
  },
  options: {
    scales: { x: { stacked: true }, y: { stacked: true } },
    plugins: {
      // every category has a bar, so a legend would take more room than the chart. the tooltip names each bar
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item) =>
            `${item.dataset.label}: ${chartMoney(item.parsed.y, props.view.currency, props.view.decimals, numberLocale.value)}`,
        },
      },
    },
  },
}))

/**
 * Start of the bucket the user opened in the payments chart, as a timestamp. Null to show every bucket
 */
const opened = ref<number | null>(null)

const openedIndex = computed(() =>
  buckets.value.findIndex((from) => from.getTime() === opened.value),
)

// close the bucket when a new span or unit no longer has it
watch(openedIndex, (index) => {
  if (index < 0) {
    opened.value = null
  }
})

useTip(
  'statistics-projections',
  () => [
    {
      target: 'statistics-payments',
      title: t('components.statisticsProjections.tip.paymentsTitle'),
      body: t('components.statisticsProjections.tip.paymentsBody'),
    },
  ],
  () => !loading.value && bars.value.length > 0,
)

useModalHistory(
  computed({
    get: () => openedIndex.value >= 0,
    set: (open) => {
      if (!open) {
        opened.value = null
      }
    },
  }),
)

function openBucket(_datasetIndex: number, index: number) {
  opened.value = buckets.value[index]?.getTime() ?? null
}

/**
 * Income and expenses of the opened bucket, each a stack of its bars across the whole width
 */
const bucketDetail = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: [
      t('components.statisticsProjections.income'),
      t('components.statisticsProjections.expense'),
    ],
    // the legend lists the datasets in order, so income comes before expenses
    datasets: [
      ...bars.value.filter((bar) => bar.stack === 'income'),
      ...bars.value.filter((bar) => bar.stack !== 'income'),
    ]
      .filter((bar) => (bar.data[openedIndex.value] ?? 0) > 0)
      .map((bar) => {
        const value = bar.data[openedIndex.value]!
        return {
          label: bar.label,
          backgroundColor: bar.backgroundColor,
          data: bar.stack === 'income' ? [value, 0] : [0, value],
        }
      }),
  },
  options: {
    indexAxis: 'y',
    scales: {
      // the axis ends at the longer row of the shown bars instead of a round number, so that row fills the width
      x: { stacked: true, bounds: 'data' },
      y: { stacked: true },
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: (item) =>
            `${item.dataset.label}: ${chartMoney(item.parsed.x, props.view.currency, props.view.decimals, numberLocale.value)}`,
        },
      },
    },
  },
}))

/**
 * True when the period ahead started before now. The balance chart then starts at the start of that period instead of now
 */
const started = computed(() => span.value.from < now.value)

/**
 * Balance where the balance chart starts: now, or at the start of a period ahead that already started
 *
 * Every record from then to now, transfers and adjustments included, is taken back out of the current balance
 */
const opening = computed(() =>
  (records.value ?? [])
    .filter(
      (item) =>
        item.datetime >= span.value.from &&
        item.datetime < now.value &&
        (props.filter.accountIds.length === 0 ||
          props.filter.accountIds.includes(item.accountId)),
    )
    .reduce(
      (balance, item) => subtractMoney(balance, item.value),
      props.view.starting,
    ),
)

/**
 * Items the balance chart adds to the opening balance. These are the records since the chart starts and what is still to come, transfers and adjustments included
 */
const changes = computed<{ value: Money }[]>(() => [
  ...inSpan.value.filter((item) => item.datetime >= span.value.from),
  ...remainders.value.map((segment) => ({
    value: amountWithin(segment, span.value),
  })),
])

/**
 * Projected balance at the end of the period ahead, with its income and expenses
 */
const projection = computed(() =>
  projectedBalance(opening.value, changes.value),
)

const balance = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: [
      started.value
        ? t('components.statisticsProjections.periodStart')
        : t('components.statisticsProjections.starting'),
      t('components.statisticsProjections.income'),
      t('components.statisticsProjections.expense'),
      t('components.statisticsProjections.final'),
    ],
    datasets: [
      {
        label: t('components.statisticsProjections.balance'),
        data: [
          moneyToNumber(projection.value.starting),
          moneyToNumber(projection.value.income),
          moneyToNumber(projection.value.expense),
          moneyToNumber(projection.value.final),
        ],
        backgroundColor: [
          CHART_COLORS.earlier,
          CHART_COLORS.income,
          CHART_COLORS.expense,
          CHART_COLORS.net,
        ],
      },
    ],
  },
  options: {
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item) =>
            chartMoney(
              item.parsed.y,
              props.view.currency,
              props.view.decimals,
              numberLocale.value,
            ),
        },
      },
    },
  },
}))

/**
 * Total of what the balance chart adds
 */
const total = computed(() =>
  addMoney(projection.value.income, projection.value.expense),
)
</script>

<template>
  <USkeleton v-if="loading" class="h-64 w-full" />
  <div v-else class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsProjections.payments') }}
      </h3>
      <StatisticsFigure
        :title="$t('components.statisticsProjections.plannedTotal')"
        :amount="total"
        :currency="view.currency"
        :decimals="view.decimals"
        colored
      />
      <!-- the trail keeps its line while empty, so opening a bucket doesn't move the chart -->
      <div class="flex min-h-6 flex-wrap items-center gap-1">
        <template v-if="openedIndex >= 0">
          <UButton
            color="neutral"
            variant="link"
            size="xs"
            @click="opened = null"
          >
            {{ $t('components.statisticsProjections.everyPeriod') }}
          </UButton>
          <UIcon
            name="material-symbols:chevron-right-rounded"
            class="rtl:-scale-x-100"
          />
          <UButton color="neutral" variant="link" size="xs" disabled>
            {{ payments.data.labels?.[openedIndex] }}
          </UButton>
        </template>
      </div>
      <p v-if="bars.length === 0" class="text-muted text-center italic">
        {{ $t('components.statisticsProjections.noPayments') }}
      </p>
      <StatisticsChart
        v-else-if="openedIndex >= 0"
        :config="bucketDetail"
        value-axis="x"
        :label="$t('components.statisticsProjections.payments')"
      />
      <StatisticsChart
        v-else
        :config="payments"
        data-tip="statistics-payments"
        :label="$t('components.statisticsProjections.payments')"
        @pick="openBucket"
      />
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsProjections.balance') }}
      </h3>
      <StatisticsFigure
        :title="$t('components.statisticsProjections.final')"
        :amount="projection.final"
        :currency="view.currency"
        :decimals="view.decimals"
      />
      <StatisticsChart
        :config="balance"
        :label="$t('components.statisticsProjections.balance')"
      />
    </section>
  </div>
</template>
