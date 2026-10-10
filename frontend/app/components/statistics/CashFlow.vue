<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { moneyToNumber, negateMoney } from '~/lib/money'
import {
  bucketCashFlow,
  bucketSums,
  cashFlow,
  changeRatio,
} from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{ view: StatisticsView }>()

const { t, locale } = useI18n()

/**
 * Which figure the three periods are compared on, which the user switches between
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

const netChange = computed(() => changeRatio(now.value.net, before.value.net))
const incomeChange = computed(() =>
  changeRatio(now.value.income, before.value.income),
)
const expenseChange = computed(() =>
  changeRatio(now.value.expense, before.value.expense),
)

/**
 * The two sides of the period as one bar each, money going out drawn as how much of it went rather than as a bar reaching the wrong way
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
            chartMoney(item.parsed.x, props.view.currency, locale.value),
        },
      },
    },
  },
}))

const buckets = computed(() =>
  bucketCashFlow(props.view.current, props.view.buckets),
)

/**
 * What each bucket of the period earned and spent, with what it was worth over the top of them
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
            `${item.dataset.label}: ${chartMoney(item.parsed.y, props.view.currency, locale.value)}`,
        },
      },
    },
  },
}))

/**
 * One period's figure per bucket, for the series the user is comparing on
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
 * One line of the comparison chart, with one point per bucket of the period on screen
 *
 * A period of its own holds one bucket more or fewer than the one on screen — February is shorter, a year ago is a day of the week out, a month spans five weeks — so a point the axis has no place for is dropped, and a bucket the shorter period never reached is left as a gap rather than drawn as zero
 */
function aligned(
  records: typeof props.view.current,
  buckets: Date[],
): (number | null)[] {
  const points = series(records, buckets)
  return props.view.buckets.map((_, index) => points[index] ?? null)
}

/**
 * The period, the one before it and the same one a year ago over one axis
 *
 * The three are lined up by how far into their own period each bucket is rather than by date, since a month has 28 to 31 of them and a year ago is a day of the week out. The axis is named after the period on screen, which is the one the other two are read against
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
            `${item.dataset.label}: ${chartMoney(item.parsed.y, props.view.currency, locale.value)}`,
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
          :change="netChange"
          colored
        />
        <StatisticsFigure
          :title="$t('components.statisticsCashFlow.income')"
          :amount="now.income"
          :currency="view.currency"
          :change="incomeChange"
        />
        <StatisticsFigure
          :title="$t('components.statisticsCashFlow.expense')"
          :amount="now.expense"
          :currency="view.currency"
          :change="expenseChange"
          :up="false"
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
        <USelect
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
