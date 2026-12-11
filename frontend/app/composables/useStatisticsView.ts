import * as schema from '~/db/schema'
import { categorySubtree, TRANSFERS } from '~/lib/categories'
import type { Money } from '~/lib/money'
import {
  matchesRecordFilter,
  NO_LABELS,
  type RecordFilter,
} from '~/lib/recordFilter'
import { bucketsOf, bucketUnit, type BucketUnit, type Range } from '~/lib/spans'
import type { StatisticsRecord } from '~/lib/statistics'
import type { AccountBalances } from './useWalletStatistics'

/**
 * Filtered data for every tab of the statistics page
 *
 * Tabs only turn this data into charts. They never query the database or filter records
 */
export interface StatisticsView {
  /**
   * The period on screen
   */
  range: Range
  /**
   * Period before `range`, for comparing every figure
   */
  previous: Range
  /**
   * Same period a year ago, shown as a third line by the comparison chart
   */
  lastYear: Range
  /**
   * Period after `range`, for the projections
   */
  next: Range
  /**
   * Bucket size of charts over time
   */
  unit: BucketUnit
  buckets: Date[]
  previousBuckets: Date[]
  lastYearBuckets: Date[]
  /**
   * Income and expense records of the period, for cash flow figures
   */
  current: StatisticsRecord[]
  earlier: StatisticsRecord[]
  earlierYear: StatisticsRecord[]
  /**
   * Every record of the period, including transfers and adjustments, for balances
   */
  balance: StatisticsRecord[]
  /**
   * Balance of the shown accounts when the period started
   */
  opening: Money
  /**
   * Current balance of the shown accounts, where projections start
   */
  starting: Money
  /**
   * Accounts in the filter, or every account if the filter has none
   */
  accounts: AccountBalances[]
  /**
   * Every account of the wallet, offered by the account filter
   */
  allAccounts: AccountBalances[]
  categories: schema.Category[]
  categoriesById: Map<string, schema.Category>
  labels: schema.Label[]
  labelIdsByRecord: Map<string, Set<string>>
  /**
   * Ids of the records shown in full. The page queries them by id
   */
  detailIds: string[]
  details: schema.Record[]
  /**
   * Main currency of the wallet. Every amount of the view is converted to it
   */
  currency: string
  /**
   * Rate of the main currency, to convert what the view doesn't hold, such as planned payments. See `wallets.rate`
   */
  rate: string
  /**
   * Decimals of the main currency, for every amount of the view
   */
  decimals: number
  loading: boolean
}

/**
 * Get the statistics of a wallet, filtered by the route's filters
 *
 * The span and the text filter in SQL, so changing them runs the queries again. The other filters work in memory
 *
 * @param labelsWanted Whether to query record labels. Only the label filter and the expenses-by-label chart need them
 */
export default function useStatisticsView(
  walletId: MaybeRefOrGetter<string>,
  filter: () => RecordFilter,
  labelsWanted: MaybeRefOrGetter<boolean>,
) {
  const statistics = useWalletStatistics(walletId, filter, labelsWanted)
  const { categories, categoriesById } = useWalletCategories(walletId)
  const { labels } = useWalletLabels(walletId)
  const main = useMainCurrency()

  const syncing = useFirstSync(
    ['accounts', 'categories', 'records'],
    statistics.queries.records,
    statistics.queries.accounts,
  )
  // every amount is shown in the currency, so the charts wait for it too
  const loading = computed(() => syncing.value || !main.value)

  const filterContext = computed(() => ({
    categoryIds: categorySubtree(categories.value, filter().categoryIds),
    transfersId: categories.value.find((category) => category.key === TRANSFERS)
      ?.id,
  }))

  function shown(rows: typeof statistics.rows.value, range: Range) {
    return rows.filter(
      (row) =>
        row.datetime >= range.from &&
        row.datetime < range.to &&
        matchesRecordFilter(
          row,
          filter(),
          filterContext.value,
          statistics.labelIdsByRecord.value.get(row.id) ?? NO_LABELS,
        ),
    )
  }

  const cash = computed(() => statistics.rows.value.filter(isCashFlowRow))

  const unit = computed(() => bucketUnit(statistics.range.value))

  const { records, accounts, recordLabels } = statistics.queries

  /**
   * True while a query runs again for new filters. Its rows still belong to the previous filters
   */
  const settling = computed(
    () =>
      records.pending.value ||
      accounts.pending.value ||
      recordLabels.pending.value,
  )

  // keep the previous view until every query has answered
  // otherwise a chart redraws once per query, sometimes mixing records and balances of different filters
  const view = computed<StatisticsView>((previous) =>
    previous && settling.value ? previous : build(),
  )

  function build(): StatisticsView {
    return {
      range: statistics.range.value,
      previous: statistics.previous.value,
      lastYear: statistics.lastYear.value,
      next: statistics.next.value,
      unit: unit.value,
      buckets: bucketsOf(statistics.range.value, unit.value),
      previousBuckets: bucketsOf(statistics.previous.value, unit.value),
      lastYearBuckets: bucketsOf(statistics.lastYear.value, unit.value),
      current: shown(cash.value, statistics.range.value),
      earlier: shown(cash.value, statistics.previous.value),
      earlierYear: shown(cash.value, statistics.lastYear.value),
      balance: shown(statistics.rows.value, statistics.range.value),
      opening: statistics.openingOf(filter().accountIds),
      starting: statistics.currentOf(filter().accountIds),
      accounts: statistics.shownAccounts(filter().accountIds),
      allAccounts: statistics.accounts.value,
      categories: categories.value,
      categoriesById: categoriesById.value,
      labels: labels.value,
      labelIdsByRecord: statistics.labelIdsByRecord.value,
      detailIds: statistics.detailIds.value,
      details: statistics.details.value,
      // only read once `loading` is false
      currency: main.value?.currency ?? '',
      rate: main.value?.rate ?? '1',
      decimals: main.value?.decimals ?? 2,
      loading: loading.value,
    }
  }

  return { view, settling, detailIds: statistics.detailIds }
}
