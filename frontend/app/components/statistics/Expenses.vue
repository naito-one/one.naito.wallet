<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { categoryAncestors } from '~/lib/categories'
import { moneyToNumber, negateMoney, type Money } from '~/lib/money'
import {
  bucketSums,
  topExpenses,
  categoryBranch,
  topTotals,
  totalsByBranch,
  totalsByCategory,
  totalsByLabel,
} from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{ view: StatisticsView }>()

/**
 * Ids of the records shown in full. The page queries them by id
 */
const detailIds = defineModel<string[]>('detailIds', { required: true })

const { t, locale } = useI18n()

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

// close the category when the filters change, because it may become empty
watch(
  () => [props.view.range, props.view.current] as const,
  () => {
    opened.value = null
  },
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

const byLabel = computed(() => {
  const { byLabel, unlabelled } = totalsByLabel(
    outgoing.value,
    props.view.labelIdsByRecord,
  )
  const rows = [...byLabel]
    .map(([id, total]): [string, Money, string] => [
      id,
      total,
      props.view.labels.find((label) => label.id === id)?.name ?? '',
    ])
    .filter(([, , name]) => name.length > 0)
  if (moneyToNumber(unlabelled) > 0) {
    rows.push(['', unlabelled, t('components.statisticsExpenses.unlabelled')])
  }
  return rows.sort(
    (one, other) => moneyToNumber(other[1]) - moneyToNumber(one[1]),
  )
})

/**
 * Slices of the pie, with their name and color
 */
const slices = computed(() => {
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
})

const pie = computed<ChartConfiguration>(() => ({
  type: 'pie',
  data: {
    labels: slices.value.map((slice) => slice.name),
    datasets: [
      {
        label: t('components.statisticsExpenses.perCategory'),
        data: slices.value.map((slice) => moneyToNumber(slice.total)),
        backgroundColor: slices.value.map((slice) => slice.color),
      },
    ],
  },
  options: {
    plugins: {
      legend: { position: 'right' },
      tooltip: {
        callbacks: {
          label: (item) =>
            `${item.label}: ${chartMoney(item.parsed, props.view.currency, locale.value)}`,
        },
      },
    },
  },
}))

function openSlice(_datasetIndex: number, index: number) {
  const slice = slices.value[index]
  if (grouping.value === 'categories' && slice?.openable) {
    opened.value = slice.id
  }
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
            `${item.dataset.label}: ${chartMoney(item.parsed.y, props.view.currency, locale.value)}`,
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

/**
 * Highest expenses of the period
 */
const highest = computed(() => topExpenses(props.view.current, TOP))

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
 * Categories with the highest expenses, descendants excluded
 */
const main = computed(() => topTotals(byCategory.value, TOP))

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
            chartMoney(item.parsed.x, props.view.currency, locale.value),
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
        <USelect
          v-model="grouping"
          :items="groupingItems"
          value-key="value"
          class="w-40"
          :aria-label="$t('components.statisticsExpenses.groupedBy')"
        />
      </div>

      <div v-if="openedCategory" class="flex flex-wrap items-center gap-1">
        <UButton
          color="neutral"
          variant="link"
          size="xs"
          @click="opened = null"
        >
          {{ $t('components.statisticsExpenses.everyCategory') }}
        </UButton>
        <template v-for="step of trail" :key="step.id">
          <UIcon name="material-symbols:chevron-right-rounded" />
          <UButton
            color="neutral"
            variant="link"
            size="xs"
            :disabled="step.id === opened"
            @click="opened = step.id"
          >
            {{ step.name }}
          </UButton>
        </template>
      </div>

      <p v-if="slices.length === 0" class="text-muted text-center italic">
        {{ $t('components.statisticsExpenses.noExpenses') }}
      </p>
      <StatisticsChart
        v-else
        :config="pie"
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
  </div>
</template>
