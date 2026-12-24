<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import {
  budgetPeriods,
  expectedWithin,
  itemsNeededFrom,
  spentIn,
} from '~/lib/budgets'
import { categoryAncestors } from '~/lib/categories'
import { distinctChartColors } from '~/utils'
import { moneyToNumber, negateMoney, type Money } from '~/lib/money'
import {
  bucketSums,
  topExpenses,
  categoryBranch,
  topTotals,
  totalsByBranch,
  totalsByCategory,
  totalsByLabel,
  type StatisticsRecord,
} from '~/lib/statistics'
import type { RecordFilter } from '~/lib/recordFilter'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{
  view: StatisticsView
  filter: RecordFilter
  walletId: string
}>()

/**
 * Ids of the records shown in full. The page queries them by id
 */
const detailIds = defineModel<string[]>('detailIds', { required: true })

const { t, locale } = useI18n()
const numberLocale = useNumberLocale()

/**
 * Number of rows in each list
 */
const TOP = 5

/**
 * Whether the pie groups expenses by category or by label
 */
const grouping = ref<'categories' | 'labels'>('categories')

const groupingItems = computed(() =>
  (['categories', 'labels'] as const).map((value) => ({
    value,
    label: t(`components.statisticsExpenses.grouping.${value}`),
  })),
)

/**
 * Category the user opened in the pie. Null to show the roots
 */
const opened = ref<string | null>(null)

/**
 * Slice the user picked in the pie: a category without children, or a label. Null if none
 */
const picked = ref<string | null>(null)

watch(
  () => props.view.range,
  () => {
    opened.value = null
  },
)

watch([opened, grouping], () => {
  picked.value = null
})

useTip(
  'statistics',
  () => [
    {
      target: 'statistics-pie',
      title: t('components.statisticsExpenses.tip.pieTitle'),
      body: t('components.statisticsExpenses.tip.pieBody'),
    },
    {
      target: 'statistics-grouping',
      title: t('components.statisticsExpenses.tip.groupingTitle'),
      body: t('components.statisticsExpenses.tip.groupingBody'),
    },
    {
      target: 'statistics-pie',
      title: t('components.statisticsExpenses.tip.adjustmentsTitle'),
      body: t('components.statisticsExpenses.tip.adjustmentsBody'),
    },
  ],
  () => slices.value.length > 0,
)

const openedCategory = computed(() =>
  opened.value ? props.view.categoriesById.get(opened.value) : undefined,
)

/**
 * Path to the opened category, to go back one level at a time
 */
const trail = computed(() => {
  if (!opened.value) {
    return []
  }
  return categoryAncestors(props.view.categoriesById, opened.value).reverse()
})

/**
 * Expenses of the period as positive amounts, for the pie
 */
const outgoing = computed(() =>
  props.view.current
    .filter((record) => moneyToNumber(record.value) < 0)
    .map((record) => ({ ...record, value: negateMoney(record.value) })),
)

const byCategory = computed(() => totalsByCategory(outgoing.value))

/**
 * Expenses of each child of the opened category, descendants included
 */
const branches = computed(() =>
  [
    ...totalsByBranch(byCategory.value, props.view.categories, opened.value),
  ].sort((one, other) => moneyToNumber(other[1]) - moneyToNumber(one[1])),
)

const byLabel = computed(() =>
  [...totalsByLabel(outgoing.value, props.view.labelIdsByRecord)]
    .map(([id, total]): [string, Money, string] => [
      id,
      total,
      props.view.labels.find((label) => label.id === id)?.name ?? '',
    ])
    .filter(([, , name]) => name.length > 0)
    .sort((one, other) => moneyToNumber(other[1]) - moneyToNumber(one[1])),
)

/**
 * Slices of the pie and series of the stacks, with their name and the color they are drawn with
 */
const slices = computed(() => {
  const listed = listedSlices()
  const colors = distinctChartColors(listed.map((slice) => slice.color))
  return listed.map((slice, index) => ({ ...slice, color: colors[index]! }))
})

/**
 * Get the slices with the color the user gave each category or label
 */
function listedSlices() {
  if (grouping.value === 'labels') {
    return byLabel.value.map(([id, total, name]) => ({
      id,
      name,
      total,
      color:
        props.view.labels.find((label) => label.id === id)?.color ??
        CHART_COLORS.earlier,
      openable: false,
    }))
  }
  return branches.value.map(([id, total]) => {
    const category = props.view.categoriesById.get(id)
    return {
      id,
      name: category?.name ?? t('general.unknownCategory'),
      total,
      color: category?.color ?? CHART_COLORS.earlier,
      // only a category with children can be opened
      openable: props.view.categories.some((child) => child.categoryId === id),
    }
  })
}

const pie = computed<ChartConfiguration>(() => ({
  type: 'pie',
  data: {
    labels: slices.value.map((slice) => slice.name),
    datasets: [
      {
        label: t('components.statisticsExpenses.perCategory'),
        data: slices.value.map((slice) => moneyToNumber(slice.total)),
        backgroundColor: slices.value.map((slice) => slice.color),
        borderWidth: slices.value.map((slice) =>
          slice.id === picked.value ? 2 : 0,
        ),
      },
    ],
  },
  options: {
    plugins: {
      legend: { position: 'right' },
      tooltip: {
        callbacks: {
          label: (item) =>
            `${item.label}: ${chartMoney(item.parsed, props.view.currency, props.view.decimals, numberLocale.value)}`,
        },
      },
    },
  },
}))

const pickedSlice = computed(() =>
  slices.value.find((slice) => slice.id === picked.value),
)

// the view rebuilds whenever a query answers, so we only close what the filters emptied
watch(slices, () => {
  if (opened.value !== null && slices.value.length === 0) {
    opened.value = null
  }
  if (picked.value !== null && !pickedSlice.value) {
    picked.value = null
  }
})

/**
 * Open the slice if it has children, otherwise pick it, or unpick it if it was picked
 */
function openSlice(_datasetIndex: number, index: number) {
  const slice = slices.value[index]
  if (!slice) {
    return
  }
  if (slice.openable) {
    opened.value = slice.id
    return
  }
  picked.value = picked.value === slice.id ? null : slice.id
}

function unpickAll() {
  opened.value = null
  picked.value = null
}

useModalHistory(
  computed({
    get: () => opened.value !== null || picked.value !== null,
    set: (open) => {
      if (!open) {
        unpickAll()
      }
    },
  }),
)

/**
 * Open a category of the trail and unpick the picked slice. We unpick it even when the category was already open
 */
function openStep(id: string) {
  opened.value = id
  picked.value = null
}

/**
 * Expenses of each branch in each bucket, stacked
 */
const stacks = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: bucketLabels(props.view.buckets, props.view.unit, locale.value),
    datasets: slices.value.map((slice) => ({
      label: slice.name,
      backgroundColor: slice.color,
      data: bucketSums(
        outgoing.value.filter((record) =>
          grouping.value === 'labels'
            ? labelOf(record.id) === slice.id
            : branchOf(record.categoryId) === slice.id,
        ),
        props.view.buckets,
      ).map((value) => moneyToNumber(value)),
    })),
  },
  options: {
    scales: { x: { stacked: true }, y: { stacked: true } },
    plugins: {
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
 * Get the child of the opened category containing the given category
 */
function branchOf(categoryId: string): string | null {
  return categoryBranch(props.view.categoriesById, categoryId, opened.value)
}

/**
 * Get the first label of a record. A stack shows each record once
 */
function labelOf(recordId: string): string {
  const [first] = props.view.labelIdsByRecord.get(recordId) ?? []
  return first ?? ''
}

function hasLabel(recordId: string): boolean {
  return Boolean(props.view.labelIdsByRecord.get(recordId)?.size)
}

/**
 * Returns true if a record is in the picked slice
 *
 * With no slice picked, a record counts when it is in the opened category. In the label view, it counts when it carries a label
 */
function inSelection(record: StatisticsRecord): boolean {
  if (grouping.value === 'labels') {
    return picked.value === null
      ? hasLabel(record.id)
      : (props.view.labelIdsByRecord.get(record.id)?.has(picked.value) ?? false)
  }
  if (picked.value !== null) {
    return branchOf(record.categoryId) === picked.value
  }
  return opened.value === null || branchOf(record.categoryId) !== null
}

/**
 * Highest expenses of the period, in the picked slice or the opened category
 */
const highest = computed(() =>
  topExpenses(props.view.current.filter(inSelection), TOP),
)

// only write new ids, because a new array runs the query again
watchEffect(() => {
  const ids = highest.value.map((record) => record.id)
  if (
    ids.length !== detailIds.value.length ||
    ids.some((id, index) => id !== detailIds.value[index])
  ) {
    detailIds.value = ids
  }
})

/**
 * Categories with the highest expenses, descendants excluded. In the label view, only records in the picked label count, or records with any label if none is picked
 */
const main = computed(() =>
  topTotals(
    grouping.value === 'labels'
      ? totalsByCategory(outgoing.value.filter(inSelection))
      : byCategory.value,
    TOP,
  ),
)

const mainChart = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: main.value.map(([id]) =>
      categoryAncestors(props.view.categoriesById, id)
        .reverse()
        .map((step) => step.name)
        .join(' › '),
    ),
    datasets: [
      {
        label: t('components.statisticsExpenses.main'),
        data: main.value.map(([, total]) => moneyToNumber(total)),
        backgroundColor: main.value.map(
          ([id]) =>
            props.view.categoriesById.get(id)?.color ?? CHART_COLORS.expense,
        ),
      },
    ],
  },
  options: {
    indexAxis: 'y',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item) =>
            chartMoney(
              item.parsed.x,
              props.view.currency,
              props.view.decimals,
              numberLocale.value,
            ),
        },
      },
    },
  },
}))

const { budgets, matcher, nameOf } = useWalletBudgets(() => props.walletId)

/**
 * Start of the records needed for the carry into each budget's first period in the range. Null when no budget rolls over
 */
// a timestamp, so the clock's ticks don't query the records again
const carriedFrom = computed(() => {
  const { range } = props.view
  let earliest: number | null = null
  for (const budget of budgets.value) {
    const first = budgetPeriods(budget, range.from, range.to)[0]
    const from = first && itemsNeededFrom(budget, first)
    if (from && from < first.from) {
      earliest = Math.min(earliest ?? Infinity, from.getTime())
    }
  }
  return earliest
})
const { records: carried } = useBudgetItems(
  () => props.walletId,
  () => (carriedFrom.value === null ? null : new Date(carriedFrom.value)),
)

/**
 * What each expense budget spent over the period, next to what it expected. Empty under a text or account filter, because a budget also counts the records those filters hide
 */
const budgetFigures = computed(() => {
  if (props.filter.text || props.filter.accountIds.length > 0) {
    return []
  }
  const items = props.view.current.map((record) => ({
    ...record,
    labelIds: [...(props.view.labelIdsByRecord.get(record.id) ?? [])],
  }))
  const { range } = props.view
  return budgets.value.flatMap((budget) => {
    const from = budget.startDate > range.from ? budget.startDate : range.from
    const to =
      budget.endDate && budget.endDate < range.to ? budget.endDate : range.to
    if (budget.income || from >= to) {
      return []
    }
    return [
      {
        name: nameOf(budget),
        spent: moneyToNumber(
          spentIn(budget, matcher.value, items, { from, to }),
        ),
        expected: moneyToNumber(
          expectedWithin(budget, matcher.value, carried.value, range),
        ),
      },
    ]
  })
})

const budgetsChart = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: budgetFigures.value.map((figure) => figure.name),
    datasets: [
      {
        label: t('components.statisticsExpenses.budgetSpent'),
        data: budgetFigures.value.map((figure) => figure.spent),
        backgroundColor: CHART_COLORS.expense,
      },
      {
        label: t('components.statisticsExpenses.budgetExpected'),
        data: budgetFigures.value.map((figure) => figure.expected),
        backgroundColor: CHART_COLORS.earlier,
      },
    ],
  },
  options: {
    indexAxis: 'y',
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
</script>

<template>
  <div class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-muted text-sm">
          {{ $t('components.statisticsExpenses.perCategory') }}
        </h3>
        <TouchSelect
          v-model="grouping"
          :items="groupingItems"
          data-tip="statistics-grouping"
          value-key="value"
          class="w-40"
          :aria-label="$t('components.statisticsExpenses.groupedBy')"
        />
      </div>

      <!-- the trail keeps its line while empty, so opening a slice doesn't move the pie -->
      <div class="flex min-h-6 flex-wrap items-center gap-1">
        <UButton
          v-if="openedCategory || pickedSlice"
          color="neutral"
          variant="link"
          size="xs"
          @click="unpickAll"
        >
          {{
            grouping === 'labels'
              ? $t('components.statisticsExpenses.everyLabel')
              : $t('components.statisticsExpenses.everyCategory')
          }}
        </UButton>
        <template v-for="step of trail" :key="step.id">
          <UIcon
            name="material-symbols:chevron-right-rounded"
            class="rtl:-scale-x-100"
          />
          <UButton
            color="neutral"
            variant="link"
            size="xs"
            :disabled="step.id === opened && !pickedSlice"
            @click="openStep(step.id)"
          >
            {{ step.name }}
          </UButton>
        </template>
        <template v-if="pickedSlice">
          <UIcon
            name="material-symbols:chevron-right-rounded"
            class="rtl:-scale-x-100"
          />
          <UButton color="neutral" variant="link" size="xs" disabled>
            {{ pickedSlice.name }}
          </UButton>
        </template>
      </div>

      <p v-if="slices.length === 0" class="text-muted text-center italic">
        {{ $t('components.statisticsExpenses.noExpenses') }}
      </p>
      <StatisticsChart
        v-else
        :config="pie"
        data-tip="statistics-pie"
        value-axis="none"
        :label="$t('components.statisticsExpenses.perCategory')"
        @pick="openSlice"
      />

      <h4 class="text-muted mt-4 text-sm">
        {{ $t('components.statisticsExpenses.stacks') }}
      </h4>
      <StatisticsChart
        :config="stacks"
        :label="$t('components.statisticsExpenses.stacks')"
      />

      <h4 class="text-muted mt-4 text-sm">
        {{ $t('components.statisticsExpenses.highest') }}
      </h4>
      <slot name="highest" :records="highest" />
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsExpenses.main') }}
      </h3>
      <StatisticsChart
        :config="mainChart"
        value-axis="x"
        height="12rem"
        :label="$t('components.statisticsExpenses.main')"
      />
    </section>

    <section v-if="budgetFigures.length > 0" class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsExpenses.budgets') }}
      </h3>
      <StatisticsChart
        :config="budgetsChart"
        value-axis="x"
        :height="`${4 + budgetFigures.length * 2.5}rem`"
        :label="$t('components.statisticsExpenses.budgets')"
      />
    </section>
  </div>
</template>
