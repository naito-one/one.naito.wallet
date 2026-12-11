<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { categorySubtree, debtCategoryKey } from '~/lib/categories'
import {
  addMoney,
  type Money,
  moneyToNumber,
  negateMoney,
  ZERO_MONEY,
} from '~/lib/money'
import type { RecordFilter } from '~/lib/recordFilter'
import { bucketsOf } from '~/lib/spans'
import { convertMoney, rateInMain } from '~/lib/rates'
import { bucketSums, projectedBalance } from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{
  view: StatisticsView
  filter: RecordFilter
  walletId: string
}>()

const { t, locale } = useI18n()
const numberLocale = useNumberLocale()

const { unsettledBetween, sharesByPlanned, queries } = useWalletPlanned(
  () => props.walletId,
)

// every query the occurrences read, so the charts draw once with every payment
const loading = useFirstSync(
  ['planned', 'planned_shares', 'planned_entries', 'records'],
  queries.planned,
  queries.shares,
  queries.entries,
  queries.records,
)

/**
 * Id of the category a debt share is recorded under, by the sign of its value
 */
function shareCategory(value: Money) {
  const key = debtCategoryKey(value)
  return props.view.categories.find((category) => category.key === key)?.id
}

/**
 * Categories in the filter, and their descendants
 */
const filteredCategories = computed(() =>
  categorySubtree(props.view.categories, props.filter.categoryIds),
)

const accountRates = computed(
  () =>
    new Map(
      props.view.allAccounts.map((account) => [
        account.id,
        rateInMain(account, props.view),
      ]),
    ),
)

/**
 * Unsettled occurrences of the next period, filtered like the records
 *
 * Occurrences only have the planned payment's account, category and amount, so the text and label filters don't apply
 */
const occurrences = computed(() =>
  unsettledBetween(props.view.next.from, props.view.next.to)
    // each debt share is a separate record, next to the record of the planned payment
    .flatMap(({ planned, date }) => [
      {
        id: `${planned.id}:${date.getTime()}`,
        accountId: planned.accountId,
        categoryId: planned.categoryId,
        value: planned.value,
        datetime: date,
      },
      ...(sharesByPlanned.value.get(planned.id) ?? []).flatMap((share) => {
        const categoryId = shareCategory(share.value)
        return categoryId
          ? [
              {
                id: `${planned.id}:${date.getTime()}:${share.debtId}`,
                accountId: planned.accountId,
                categoryId,
                value: share.value,
                datetime: date,
              },
            ]
          : []
      }),
    ])
    .filter((occurrence) => {
      if (
        props.filter.accountIds.length > 0 &&
        !props.filter.accountIds.includes(occurrence.accountId)
      ) {
        return false
      }
      return (
        filteredCategories.value.size === 0 ||
        filteredCategories.value.has(occurrence.categoryId)
      )
    })
    .map((occurrence) => ({
      ...occurrence,
      // in the main currency, like the records of the view
      value: convertMoney(
        occurrence.value,
        accountRates.value.get(occurrence.accountId) ?? props.view.rate,
        props.view.rate,
      ),
    })),
)

const buckets = computed(() => bucketsOf(props.view.next, props.view.unit))

/**
 * Categories of the next period's payments, with their color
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
 * Planned income and expenses per bucket of the next period, stacked by category, both positive
 */
const payments = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: bucketLabels(buckets.value, props.view.unit, locale.value),
    datasets: categories.value.map((category) => ({
      label: category.name,
      backgroundColor: category.color,
      borderWidth: 1,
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
            `${item.dataset.label}: ${chartMoney(item.parsed.y, props.view.currency, props.view.decimals, numberLocale.value)}`,
        },
      },
    },
  },
}))

/**
 * Projected balance at the end of the next period, with its income and expenses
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
 * Total of the next period's planned payments
 */
const total = computed(() =>
  occurrences.value.reduce((sum, one) => addMoney(sum, one.value), ZERO_MONEY),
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
      <p v-if="occurrences.length === 0" class="text-muted text-center italic">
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
        :decimals="view.decimals"
      />
      <StatisticsChart
        :config="balance"
        :label="$t('components.statisticsProjections.balance')"
      />
    </section>
  </div>
</template>
