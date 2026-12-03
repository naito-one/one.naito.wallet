<script setup lang="ts">
import {
  bucketLabels,
  chartMoney,
  CHART_COLORS,
  type ChartConfiguration,
} from '~/lib/chart'
import { moneyToNumber } from '~/lib/money'
import { balanceSeries } from '~/lib/statistics'
import type { StatisticsView } from '~/composables/useStatisticsView'

const props = defineProps<{ view: StatisticsView }>()

const { t, locale } = useI18n()
const numberLocale = useNumberLocale()

/**
 * Balance of the shown accounts at the end of each bucket
 */
const series = computed(() =>
  balanceSeries(props.view.opening, props.view.balance, props.view.buckets),
)

/**
 * Balance at the end of the period. The opening balance if there are no buckets
 */
const closing = computed(
  () => series.value[series.value.length - 1] ?? props.view.opening,
)

const trend = computed<ChartConfiguration>(() => ({
  type: 'line',
  data: {
    labels: bucketLabels(props.view.buckets, props.view.unit, locale.value),
    datasets: [
      {
        label: t('components.statisticsBalance.trend'),
        data: series.value.map((value) => moneyToNumber(value)),
        borderColor: CHART_COLORS.net,
        backgroundColor: `${CHART_COLORS.net}33`,
        fill: true,
        tension: 0.2,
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
 * Balance of each account at the end of the period, biggest first
 */
const byAccount = computed(() =>
  [...props.view.accounts].sort(
    (one, other) => moneyToNumber(other.closing) - moneyToNumber(one.closing),
  ),
)

const perAccount = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: byAccount.value.map((account) => account.name),
    datasets: [
      {
        label: t('components.statisticsBalance.perAccount'),
        data: byAccount.value.map((account) => moneyToNumber(account.closing)),
        backgroundColor: byAccount.value.map((account) =>
          moneyToNumber(account.closing) < 0
            ? CHART_COLORS.expense
            : CHART_COLORS.income,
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
</script>

<template>
  <div class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <StatisticsFigure
        :title="$t('components.statisticsBalance.trend')"
        :amount="closing"
        :currency="view.currency"
        :decimals="view.decimals"
        :previous="view.opening"
      />
      <StatisticsChart
        :config="trend"
        :label="$t('components.statisticsBalance.trend')"
      />
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsBalance.perAccount') }}
      </h3>
      <p v-if="byAccount.length === 0" class="text-muted text-center italic">
        {{ $t('components.statisticsBalance.noAccounts') }}
      </p>
      <StatisticsChart
        v-else
        :config="perAccount"
        value-axis="x"
        :label="$t('components.statisticsBalance.perAccount')"
        :height="`${Math.max(byAccount.length * 2.5, 8)}rem`"
      />
    </section>
  </div>
</template>
