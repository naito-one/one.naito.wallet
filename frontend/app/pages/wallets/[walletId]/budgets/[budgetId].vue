<script setup lang="ts">
import { and, desc, eq, getTableColumns, gte, lt, not, sql } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  availableIn,
  budgetPeriods,
  deleteBudget,
  itemsNeededFrom,
  periodAmount,
  rollsOver,
  shownPeriod,
  spentIn,
  type BudgetWithRules,
} from '~/lib/budgets'
import { chartMoney, CHART_COLORS, type ChartConfiguration } from '~/lib/chart'
import { moneyToNumber, ZERO_MONEY, type Money } from '~/lib/money'
import type { Range } from '~/lib/spans'
import { runAfterRedraw } from '~/utils'

definePageMeta({
  layout: 'wallet',
  backTo: (route) => `/wallets/${route.params.walletId}/budgets`,
})

/**
 * Most past periods the chart shows
 */
const CHART_PERIODS = 12

const route = useRoute()
const { t, locale } = useI18n()
const numberLocale = useNumberLocale()
const failed = useErrorToast()
const notFound = useBudgetNotFound()
const router = useRouter()
const localePath = useLocalePath()
const modalHistory = useNuxtApp().$modalHistory

// the global wallet middleware already checked that walletId and budgetId are UUIDs, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)
const budgetId = computed(() => route.params.budgetId as string)

const materialised = useMaterialisePlanned(walletId)
const main = useMainCurrency()
const now = useClock()

const {
  accounts,
  accountsById,
  categories,
  categoriesById,
  labels,
  labelsById,
  labelsByRecord,
  queries,
} = useWalletData(walletId)
const { debts } = useWalletDebts(walletId)
const {
  budgets,
  matcher,
  nameOf,
  queries: budgetQueries,
} = useWalletBudgets(walletId)
const { planned, queries: plannedQueries } = useWalletPlanned(walletId)

const editing = ref(false)

// true once the user deleted the budget, while we leave the page
const leaving = ref(false)

// the form deleting the budget is still open when it disappears. We keep the last one found until we leave, so the form isn't torn down while open
const budget = computed<BudgetWithRules | undefined>(
  (previous) =>
    budgets.value.find((budget) => budget.id === budgetId.value) ??
    (editing.value || leaving.value ? previous : undefined),
)

/**
 * Go back to the previous page once the form closed, or to the wallet's budgets when there is none
 */
async function leave() {
  leaving.value = true
  await modalHistory.idle()
  if (window.history.state?.back) {
    router.back()
  } else {
    await navigateTo(localePath(`/wallets/${walletId.value}/budgets`), {
      replace: true,
    })
  }
}

/**
 * Periods the user can page through: from the budget's start to the one it shows now
 */
const periods = computed(() => {
  const current = budget.value && shownPeriod(budget.value, now.value)
  return current
    ? budgetPeriods(budget.value!, budget.value!.startDate, current.to)
    : []
})

/**
 * How many periods before the current one the page shows
 */
const back = useQueryParam<string>('back', '0')
const index = computed(() =>
  Math.max(0, periods.value.length - 1 - (Number(back.value) || 0)),
)
const period = computed(() => periods.value[index.value])

function page(step: number) {
  back.value = String(periods.value.length - 1 - (index.value + step))
}

/**
 * Periods of the chart: the shown one and those before it, over the last year at most
 */
const chartPeriods = computed(() => {
  const shown = period.value
  if (!shown) {
    return []
  }
  const yearAgo = DateTime.fromJSDate(shown.from).minus({ years: 1 }).toJSDate()
  return periods.value
    .slice(0, index.value + 1)
    .filter((range) => range.to > yearAgo)
    .slice(-CHART_PERIODS)
})

/**
 * Start of the records the chart and the carry into its periods need, and of the last 12 months the form averages
 */
// a timestamp, so the clock's ticks don't query the records again
const itemsFrom = computed(() => {
  const first = chartPeriods.value[0]
  return Math.min(
    budget.value && first
      ? itemsNeededFrom(budget.value, first).getTime()
      : Infinity,
    DateTime.fromJSDate(now.value)
      .minus({ months: 12 })
      .startOf('day')
      .toMillis(),
  )
})
const { records: items, queries: itemQueries } = useBudgetItems(
  walletId,
  () => new Date(itemsFrom.value),
)

/**
 * Records of the wallet in the shown period. `budgetRecords` keeps those the budget counts
 */
const periodRecords = liveIncrementalQuery(
  () =>
    db
      .select(getTableColumns(schema.records))
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId.value),
          not(schema.accounts.deleted),
          not(schema.records.deleted),
          period.value
            ? and(
                gte(schema.records.datetime, period.value.from),
                lt(schema.records.datetime, period.value.to),
              )
            : sql`false`,
        ),
      )
      .orderBy(desc(schema.records.datetime), schema.records.id),
  schema.records.id,
)

const loading = useFirstSync(
  [
    'accounts',
    'categories',
    'labels',
    'budgets',
    'budget_labels',
    'budget_amounts',
    'records',
    'record_labels',
    'planned',
    'planned_labels',
  ],
  budgetQueries.budgets,
  budgetQueries.labels,
  budgetQueries.amounts,
  queries.accounts,
  queries.labels,
  queries.recordLabels,
  itemQueries.records,
  periodRecords,
  plannedQueries.planned,
  plannedQueries.plannedLabels,
)

useLeaveWhenMissing(
  () => !loading.value && !budget.value,
  () => notFound(walletId.value),
)

const budgetRecords = computed<schema.Record[]>((previous) => {
  const current = budget.value
  if (previous && settling.value) {
    return previous
  }
  if (!current) {
    return []
  }
  return (periodRecords.rows.value ?? []).filter((record) =>
    matcher.value.matches(current, {
      ...record,
      labelIds: (labelsByRecord.value.get(record.id) ?? []).map(
        (label) => label.id,
      ),
    }),
  )
})

/**
 * Planned payments with a payment still to come that the budget counts
 */
const budgetPlanned = computed(() => {
  const current = budget.value
  if (!current) {
    return []
  }
  return planned.value.filter(
    (payment) =>
      payment.nextDate !== null &&
      matcher.value.matches(current, {
        categoryId: payment.categoryId,
        value: payment.value,
        datetime: payment.nextDate,
        labelIds: payment.labels.map((label) => label.id),
      }),
  )
})

/**
 * True while the queries run again for another period. Their rows still belong to the period shown before
 */
const settling = computed(
  () =>
    itemQueries.records.pending.value ||
    itemQueries.recordLabels.pending.value ||
    periodRecords.pending.value,
)

// keep the previous figures until every query has answered
// otherwise the chart redraws once per query, and its animation starts again halfway
const figures = computed<Figure[]>((previous) =>
  previous && settling.value
    ? previous
    : chartPeriods.value.map((range) => ({
        range,
        spent: budget.value
          ? spentIn(budget.value, matcher.value, items.value, range)
          : ZERO_MONEY,
        expected: budget.value
          ? availableIn(budget.value, matcher.value, items.value, range)
          : ZERO_MONEY,
        amount: budget.value ? periodAmount(budget.value, range) : ZERO_MONEY,
      })),
)

interface Figure {
  range: Range
  /**
   * What the period's records spent or received, as a positive amount
   */
  spent: Money
  /**
   * What the period has to spend or receive. Negative when earlier periods overspent more than its amount
   */
  expected: Money
  /**
   * Amount the budget sets for the period, without what earlier periods carry into it
   */
  amount: Money
}

const shownFigure = computed(() => figures.value.at(-1))

/**
 * First and last day of the shown period
 */
const periodDates = computed(() => {
  if (!period.value) {
    return ''
  }
  // the end is excluded, so the last day is the one before
  return `${day(period.value.from)} - ${day(new Date(period.value.to.getTime() - 1))}`
})

function day(date: Date) {
  return DateTime.fromJSDate(date)
    .reconfigure({ locale: locale.value })
    .toLocaleString(DateTime.DATE_MED)
}

/**
 * What each period recorded as bars, and its amount as a stepped line. A budget that rolls over adds a line with the carry included
 */
const chart = computed<ChartConfiguration>(() => ({
  type: 'bar',
  data: {
    labels: figures.value.map(({ range }) =>
      DateTime.fromJSDate(range.from)
        .reconfigure({ locale: locale.value })
        .toFormat('d MMM'),
    ),
    datasets: [
      ...(budget.value && rollsOver(budget.value)
        ? [
            {
              type: 'line' as const,
              label: t('pages.wallets-walletId-budgets-budgetId.available'),
              data: figures.value.map(({ expected }) =>
                moneyToNumber(expected),
              ),
              borderColor: CHART_COLORS.net,
              stepped: 'middle' as const,
            },
          ]
        : []),
      {
        type: 'line' as const,
        label: t('pages.wallets-walletId-budgets-budgetId.expected'),
        data: figures.value.map(({ amount }) => moneyToNumber(amount)),
        borderColor:
          budget.value && rollsOver(budget.value)
            ? CHART_COLORS.earlier
            : CHART_COLORS.net,
        stepped: 'middle' as const,
      },
      {
        label: t('pages.wallets-walletId-budgets-budgetId.spent'),
        data: figures.value.map(({ spent }) => moneyToNumber(spent)),
        backgroundColor: budget.value?.income
          ? CHART_COLORS.income
          : CHART_COLORS.expense,
      },
    ],
  },
  options: {
    plugins: {
      tooltip: {
        callbacks: {
          label: (item) =>
            `${item.dataset.label}: ${chartMoney(item.parsed.y, main.value?.currency ?? '', main.value?.decimals ?? 2, numberLocale.value)}`,
        },
      },
    },
  },
}))

const adding = ref(false)
const planning = ref(false)
const confirmingDelete = ref(false)
useModalHistory(confirmingDelete)
const busy = ref(false)

async function onDelete() {
  const current = budget.value
  if (busy.value || !current) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  // set before the budget disappears, so we don't redirect to the not found page
  leaving.value = true
  try {
    await deleteBudget(current)
    confirmingDelete.value = false
    await leave()
  } catch (e) {
    leaving.value = false
    failed(t('pages.wallets-walletId-budgets-budgetId.deleteFailed'), e)
  } finally {
    busy.value = false
  }
}

async function editInstead() {
  confirmingDelete.value = false
  await modalHistory.idle()
  editing.value = true
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-34 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 md:pb-37 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{
        $t(
          'pages.wallets-walletId-budgets-budgetId.wallets-walletId-budgets-budgetId',
        )
      }}
    </h2>

    <div v-if="periods.length > 1 && period" class="flex w-full items-center">
      <IconButton
        :label="$t('pages.wallets-walletId-budgets-budgetId.older')"
        color="neutral"
        variant="ghost"
        square
        :disabled="index === 0"
        class="shrink-0 p-1.5"
        icon="material-symbols:chevron-left-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
        @click="page(-1)"
      />
      <span class="grow text-center">{{ periodDates }}</span>
      <IconButton
        :label="$t('pages.wallets-walletId-budgets-budgetId.newer')"
        color="neutral"
        variant="ghost"
        square
        :disabled="index === periods.length - 1"
        class="shrink-0 p-1.5"
        icon="material-symbols:chevron-right-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
        @click="page(1)"
      />
    </div>

    <!-- padding to align with the records, which need it for their hover background -->
    <div class="mb-4 w-full px-2">
      <BudgetSkeleton v-if="!budget || !main" />
      <BudgetItem
        v-else
        :budget="budget"
        :name="nameOf(budget)"
        :category="
          budget.categoryId ? categoriesById.get(budget.categoryId) : undefined
        "
        :labels="budget.labelIds.flatMap((id) => labelsById.get(id) ?? [])"
        :period="period"
        :spent="shownFigure?.spent ?? ZERO_MONEY"
        :amount="shownFigure?.expected ?? ZERO_MONEY"
        :currency="main.currency"
        :decimals="main.decimals"
        :now="now"
      />
    </div>

    <template v-if="figures.length > 1">
      <h3 class="w-full px-2 font-medium">
        {{ $t('pages.wallets-walletId-budgets-budgetId.periods') }}
      </h3>
      <StatisticsChart
        :config="chart"
        :label="$t('pages.wallets-walletId-budgets-budgetId.periods')"
        class="w-full"
      />
    </template>

    <template v-if="budgetPlanned.length > 0">
      <h3 class="w-full px-2 font-medium">
        {{ $t('pages.wallets-walletId-budgets-budgetId.planned') }}
      </h3>
      <ul class="w-full">
        <li v-for="payment of budgetPlanned" :key="payment.id">
          <NuxtLink
            :to="`/wallets/${walletId}/planned/${payment.id}`"
            class="hover:bg-elevated block w-full rounded-md p-2"
          >
            <PlannedItem
              :planned="payment"
              :category="categoriesById.get(payment.categoryId)"
              :account="accountsById.get(payment.accountId)"
              :pending-known="materialised"
            />
          </NuxtLink>
        </li>
      </ul>
    </template>

    <h3 class="w-full px-2 font-medium">
      {{ $t('pages.wallets-walletId-budgets-budgetId.records') }}
    </h3>

    <ul v-if="loading && budgetRecords.length === 0" class="w-full">
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <p
      v-else-if="budgetRecords.length === 0"
      class="text-muted text-center italic"
    >
      {{ $t('pages.wallets-walletId-budgets-budgetId.noRecords') }}
    </p>

    <RecordList
      :wallet-id="walletId"
      :debts="debts"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :records="budgetRecords"
    />

    <ul
      class="pointer-events-none fixed inset-e-8 bottom-[calc(4rem+var(--safe-bottom))] flex items-end gap-4 *:pointer-events-auto"
    >
      <li>
        <IconButton
          :label="$t('general.addRecord')"
          :tooltip="{ content: { side: 'top' } }"
          square
          class="rounded-full p-5 shadow-lg"
          :disabled="!budget || accounts.length === 0"
          icon="material-symbols:add-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
          @click="adding = true"
        />
      </li>
      <li>
        <IconButton
          :label="$t('pages.wallets-walletId-budgets-budgetId.planPayment')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          :disabled="!budget || accounts.length === 0"
          icon="material-symbols:event-upcoming-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
          @click="planning = true"
        />
      </li>
      <li>
        <IconButton
          :label="$t('general.editBudget')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          :disabled="!budget"
          icon="material-symbols:edit-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
          @click="editing = true"
        />
      </li>
      <li>
        <IconButton
          :label="$t('pages.wallets-walletId-budgets-budgetId.delete')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="error"
          class="rounded-full p-5 shadow-lg"
          :disabled="!budget"
          icon="material-symbols:delete-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
          @click="confirmingDelete = true"
        />
      </li>
    </ul>
  </div>

  <template v-if="budget">
    <BudgetFormModal
      v-model:open="editing"
      :wallet-id="walletId"
      :budget="budget"
      :categories="categories"
      :labels="labels"
      :records="items"
      :matcher="matcher"
      :currency="main?.currency ?? ''"
      :decimals="main?.decimals ?? 2"
      :period="period"
    />

    <RecordFormModal
      v-model:open="adding"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :budget="budget"
    />

    <RecordFormModal
      v-model:open="planning"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :budget="budget"
      warn-if-past
    />

    <UModal
      v-model:open="confirmingDelete"
      :title="$t('pages.wallets-walletId-budgets-budgetId.delete')"
    >
      <template #body>
        <p>{{ $t('pages.wallets-walletId-budgets-budgetId.deleteWarning') }}</p>
        <i18n-t
          scope="global"
          keypath="pages.wallets-walletId-budgets-budgetId.endInstead"
          tag="p"
          class="mt-2"
        >
          <template #link>
            <ULink as="button" class="text-primary" @click="editInstead">
              {{ $t('pages.wallets-walletId-budgets-budgetId.endInsteadLink') }}
            </ULink>
          </template>
        </i18n-t>
        <div class="mt-6 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="subtle"
            @click="confirmingDelete = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton color="error" block :loading="busy" @click="onDelete">
            {{ $t('general.delete') }}
          </UButton>
        </div>
      </template>
    </UModal>
  </template>
</template>
