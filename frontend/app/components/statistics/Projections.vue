<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { categorySubtree } from '~/lib/categories'
import { addMoney, moneyToNumber, negateMoney, ZERO_MONEY } from '~/lib/money'
import type { RecordFilter } from '~/lib/recordFilter'
import { bucketsOf } from '~/lib/spans'
import { bucketSums, projectedBalance } from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{
  view: StatisticsView
  filter: RecordFilter
  walletId: string
}>()

const { t, locale } = useI18n()

const { unsettledBetween, queries } = useWalletPlanned(() => props.walletId)

const loading = useFirstSync(['planned', 'planned_entries'], queries.planned)

/**
 * The categories the filter names and everything under them, so picking a category brings what is filed below it
 */
const filteredCategories = computed(() =>
  categorySubtree(props.view.categories, props.filter.categoryIds),
)

/**
 * Every occurrence of the period ahead nothing has settled, narrowed the way the records of the period on screen are
 *
 * An occurrence is a projection rather than a row, so it carries the planned payment's account, category and amount and nothing else: there is no payee to search and no label link to read
 */
const occurrences = computed(() =>
  unsettledBetween(props.view.next.from, props.view.next.to)
    .filter(({ planned }) => {
      if (
        props.filter.accountIds.length > 0 &&
        !props.filter.accountIds.includes(planned.accountId)
      ) {
        return false
      }
      return (
        filteredCategories.value.size === 0 ||
        filteredCategories.value.has(planned.categoryId)
      )
    })
    .map(({ planned, date }) => ({
      id: `${planned.id}:${date.getTime()}`,
      accountId: planned.accountId,
      categoryId: planned.categoryId,
      value: planned.value,
      datetime: date,
    })),
)

const buckets = computed(() => bucketsOf(props.view.next, props.view.unit))

/**
 * The categories the period ahead has a payment filed under, each with what it is drawn in
 */
const categories = computed(() => {
  const ids = [...new Set(occurrences.value.map((one) => one.categoryId))]
  return ids.map((id) => {
    const category = props.view.categoriesById.get(id)
    return {
      id,
      name: category?.name ?? t('general.unknownCategory'),
      color: category?.color ?? CHART_COLORS.earlier,
    }
  })
})

/**
 * What the period ahead owes and earns per bucket, stacked by category
 *
 * Money leaving and money arriving are both drawn as how much of it moves, since a planned payment of either kind is one the user wants to see coming
 */
const payments = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: bucketLabels(buckets.value, props.view.unit, locale.value),
    datasets: categories.value.map((category) => ({
      label: category.name,
      backgroundColor: category.color,
      data: bucketSums(
        occurrences.value
          .filter((one) => one.categoryId === category.id)
          .map((one) => ({
            ...one,
            value:
              moneyToNumber(one.value) < 0 ? negateMoney(one.value) : one.value,
          })),
        buckets.value,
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
 * What the shown accounts would hold at the end of the period ahead, and the two sides that get them there
 */
const projection = computed(() =>
  projectedBalance(props.view.starting, occurrences.value),
)

const balance = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: [
      t('components.statisticsProjections.starting'),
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
            chartMoney(item.parsed.y, props.view.currency, locale.value),
        },
      },
    },
  },
}))

/**
 * What the period ahead owes in total, which is every planned payment of it added up
 */
const total = computed(() =>
  occurrences.value.reduce((sum, one) => addMoney(sum, one.value), ZERO_MONEY),
)
</script>

<template>
  <div class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsProjections.payments') }}
      </h3>
      <StatisticsFigure
        :title="$t('components.statisticsProjections.plannedTotal')"
        :amount="total"
        :currency="view.currency"
        colored
      />
      <USkeleton
        v-if="loading && occurrences.length === 0"
        class="h-64 w-full"
      />
      <p
        v-else-if="occurrences.length === 0"
        class="text-muted text-center italic"
      >
        {{ $t('components.statisticsProjections.noPayments') }}
      </p>
      <StatisticsChart
        v-else
        :config="payments"
        :label="$t('components.statisticsProjections.payments')"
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
      />
      <StatisticsChart
        :config="balance"
        :label="$t('components.statisticsProjections.balance')"
      />
    </section>
  </div>
</template>
