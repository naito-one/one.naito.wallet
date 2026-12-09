<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { moneyToNumber, negateMoney } from '~/lib/money'
import { bucketCashFlow, bucketSums, cashFlow } from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{ view: StatisticsView }>()

const { t, locale } = useI18n()
const numberLocale = useNumberLocale()

/**
 * Figure the comparison chart shows
 */
type Compared = 'net' | 'income' | 'expense'

const compared = ref<Compared>('net')

const comparedItems = computed(() =>
  (['net', 'income', 'expense'] as Compared[]).map((value) => ({
    value,
    label: t(`components.statisticsCashFlow.compared.${value}`),
  })),
)

const now = computed(() => cashFlow(props.view.current))
const before = computed(() => cashFlow(props.view.earlier))

/**
 * Income and expenses of the period as one bar each, both positive
 */
const sides = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: [
      t('components.statisticsCashFlow.income'),
      t('components.statisticsCashFlow.expense'),
    ],
    datasets: [
      {
        label: t('components.statisticsCashFlow.title'),
        data: [
          moneyToNumber(now.value.income),
          moneyToNumber(negateMoney(now.value.expense)),
        ],
        backgroundColor: [CHART_COLORS.income, CHART_COLORS.expense],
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

const buckets = computed(() =>
  bucketCashFlow(props.view.current, props.view.buckets),
)

/**
 * Income and expenses of each bucket, with the net as a line
 */
const trend = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: bucketLabels(props.view.buckets, props.view.unit, locale.value),
    datasets: [
      {
        type: 'line' as const,
        label: t('components.statisticsCashFlow.compared.net'),
        data: buckets.value.net.map((value) => moneyToNumber(value)),
        borderColor: CHART_COLORS.net,
        tension: 0.2,
      },
      {
        label: t('components.statisticsCashFlow.income'),
        data: buckets.value.income.map((value) => moneyToNumber(value)),
        backgroundColor: CHART_COLORS.income,
      },
      {
        label: t('components.statisticsCashFlow.expense'),
        data: buckets.value.expense.map((value) =>
          moneyToNumber(negateMoney(value)),
        ),
        backgroundColor: CHART_COLORS.expense,
      },
    ],
  },
  options: {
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
 * Get the compared figure of each bucket
 */
function series(records: typeof props.view.current, buckets: Date[]) {
  if (compared.value === 'net') {
    return bucketSums(records, buckets).map((value) => moneyToNumber(value))
  }
  const flow = bucketCashFlow(records, buckets)
  const side = compared.value === 'income' ? flow.income : flow.expense
  return side.map((value) =>
    moneyToNumber(compared.value === 'expense' ? negateMoney(value) : value),
  )
}

/**
 * Get one line of the comparison chart, with one point per bucket of the shown period
 *
 * Periods can have different bucket counts. Extra points are dropped, and missing ones are gaps instead of zero
 */
function aligned(
  records: typeof props.view.current,
  buckets: Date[],
): (number | null)[] {
  const points = series(records, buckets)
  return props.view.buckets.map((_, index) => points[index] ?? null)
}

/**
 * Shown period, previous period and same period a year ago on one axis
 *
 * Buckets are aligned by position in their period, not by date. The axis uses the shown period's dates
 */
const comparison = computed<ChartConfiguration>(() => ({
  type: 'line',
  data: {
    labels: bucketLabels(props.view.buckets, props.view.unit, locale.value),
    datasets: [
      {
        label: t('components.statisticsCashFlow.thisPeriod'),
        data: aligned(props.view.current, props.view.buckets),
        borderColor: CHART_COLORS.net,
        tension: 0.2,
      },
      {
        label: t('components.statisticsCashFlow.lastPeriod'),
        data: aligned(props.view.earlier, props.view.previousBuckets),
        borderColor: CHART_COLORS.earlier,
        tension: 0.2,
      },
      {
        label: t('components.statisticsCashFlow.lastYear'),
        data: aligned(props.view.earlierYear, props.view.lastYearBuckets),
        borderColor: CHART_COLORS.lastYear,
        tension: 0.2,
      },
    ],
  },
  options: {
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
</script>

<template>
  <div class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <div class="flex flex-wrap gap-6">
        <StatisticsFigure
          :title="$t('components.statisticsCashFlow.title')"
          :amount="now.net"
          :currency="view.currency"
          :decimals="view.decimals"
          :previous="before.net"
          colored
        />
        <StatisticsFigure
          :title="$t('components.statisticsCashFlow.income')"
          :amount="now.income"
          :currency="view.currency"
          :decimals="view.decimals"
          :previous="before.income"
        />
        <StatisticsFigure
          :title="$t('components.statisticsCashFlow.expense')"
          :amount="now.expense"
          :currency="view.currency"
          :decimals="view.decimals"
          :previous="before.expense"
          spending
        />
      </div>
      <StatisticsChart
        :config="sides"
        value-axis="x"
        height="10rem"
        :label="$t('components.statisticsCashFlow.title')"
      />
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsCashFlow.trend') }}
      </h3>
      <StatisticsChart
        :config="trend"
        :label="$t('components.statisticsCashFlow.trend')"
      />
    </section>

    <section class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-muted text-sm">
          {{ $t('components.statisticsCashFlow.comparison') }}
        </h3>
        <TouchSelect
          v-model="compared"
          :items="comparedItems"
          value-key="value"
          class="w-40"
          :aria-label="$t('components.statisticsCashFlow.comparedOn')"
        />
      </div>
      <StatisticsChart
        :config="comparison"
        :label="$t('components.statisticsCashFlow.comparison')"
      />
    </section>
  </div>
</template>
