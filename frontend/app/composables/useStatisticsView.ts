import * as schema from '~/db/schema'
import { categorySubtree } from '~/lib/categories'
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
 * Everything every tab of the statistics page reads, worked out once
 *
 * The tabs are presentation only: each one turns these rows into the charts it shows, and nothing in a tab queries the database or narrows a record again
 */
export interface StatisticsView {
  /**
   * The period on screen
   */
  range: Range
  /**
   * The period before it, which every figure on screen is compared against
   */
  previous: Range
  /**
   * The same period a year ago, which the comparison chart shows as a third line
   */
  lastYear: Range
  /**
   * The period after the one on screen, which the projections are made for
   */
  next: Range
  /**
   * How the period is cut up for a chart that draws it over time
   */
  unit: BucketUnit
  buckets: Date[]
  previousBuckets: Date[]
  lastYearBuckets: Date[]
  /**
   * The records of the period that are money the wallet earned or spent, which is what every cash flow figure counts
   */
  current: StatisticsRecord[]
  earlier: StatisticsRecord[]
  earlierYear: StatisticsRecord[]
  /**
   * Every record of the period, transfers and adjustments included, which is what a balance counts
   */
  balance: StatisticsRecord[]
  /**
   * What the shown accounts held when the period started
   */
  opening: Money
  /**
   * What the shown accounts hold now, which is where a projection starts
   */
  starting: Money
  /**
   * The accounts the filter names, which is every account of the wallet while it names none
   */
  accounts: AccountBalances[]
  /**
   * Every account of the wallet, which is what the account control offers: narrowing the control to the accounts already chosen would leave the user unable to choose another
   */
  allAccounts: AccountBalances[]
  categories: schema.Category[]
  categoriesById: Map<string, schema.Category>
  labels: schema.Label[]
  labelIdsByRecord: Map<string, Set<string>>
  /**
   * The ids of the records shown in full, which the page asks the database for by id
   */
  detailIds: string[]
  details: schema.Record[]
  // the wallet's own currency, which every total on screen assumes its accounts are in. a wallet holding accounts in several currencies needs a rate before those accounts can be added up at all
  currency: string
  loading: boolean
}

/**
 * The statistics of a wallet over the period the filter names, narrowed by everything the filter says
 *
 * The span and the text narrow in SQL, so changing either reopens the queries; the accounts, the categories, the labels and the side of zero narrow the rows this already holds
 *
 * @param labelsWanted Whether the label links are read, which only the label filter and the expenses-by-label chart need
 */
export default function useStatisticsView(
  walletId: MaybeRefOrGetter<string>,
  filter: () => RecordFilter,
  labelsWanted: MaybeRefOrGetter<boolean>,
) {
  const statistics = useWalletStatistics(walletId, filter, labelsWanted)
  const { categories, categoriesById } = useWalletCategories(walletId)
  const { labels } = useWalletLabels(walletId)
  const currency = useWalletCurrency(walletId)

  const loading = useFirstSync(
    ['accounts', 'categories', 'records'],
    statistics.queries.records,
  )

  /**
   * The categories the filter names and everything under them, so picking a category brings what is filed below it
   */
  const filteredCategories = computed(() =>
    categorySubtree(categories.value, filter().categoryIds),
  )

  function shown(rows: typeof statistics.rows.value, range: Range) {
    return rows.filter(
      (row) =>
        row.datetime >= range.from &&
        row.datetime < range.to &&
        matchesRecordFilter(
          row,
          filter(),
          filteredCategories.value,
          statistics.labelIdsByRecord.value.get(row.id) ?? NO_LABELS,
        ),
    )
  }

  const cash = computed(() => statistics.rows.value.filter(isCashFlowRow))

  const unit = computed(() => bucketUnit(statistics.range.value))

  const view = computed<StatisticsView>(() => ({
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
    currency: currency.value,
    loading: loading.value,
  }))

  return { view, detailIds: statistics.detailIds }
}
