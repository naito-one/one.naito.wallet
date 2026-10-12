import * as schema from '~/db/schema'
import {
  addMoney,
  divideMoney,
  moneySign,
  moneyToNumber,
  ZERO_MONEY,
  type Money,
} from './money'
import { rangeDays, type Range } from './spans'

/**
 * Record fields queried for statistics
 *
 * The page keeps a year of records in memory, so it selects only these columns
 */
export type StatisticsRecord = Pick<
  schema.Record,
  'id' | 'accountId' | 'categoryId' | 'value' | 'datetime'
>

/**
 * Income and expense over a period
 */
export interface CashFlow {
  /**
   * Positive or zero
   */
  income: Money
  /**
   * Negative or zero
   */
  expense: Money
  /**
   * Sum of `income` and `expense`
   */
  net: Money
}

/**
 * Get the cash flow of `records`. A record of zero counts on neither side
 */
export function cashFlow(records: readonly StatisticsRecord[]): CashFlow {
  let income = ZERO_MONEY
  let expense = ZERO_MONEY
  for (const record of records) {
    if (moneySign(record.value) > 0) {
      income = addMoney(income, record.value)
    } else {
      expense = addMoney(expense, record.value)
    }
  }
  return { income, expense, net: addMoney(income, expense) }
}

/**
 * Get the change from `previous` to `current` as a ratio of their absolute values
 *
 * Spending 50 after spending 100 is -0.5. Null if `previous` is zero, or the two have opposite signs
 */
export function changeRatio(current: Money, previous: Money): number | null {
  const before = moneyToNumber(previous)
  const now = moneyToNumber(current)
  if (before === 0) {
    return null
  }
  if (now !== 0 && Math.sign(now) !== Math.sign(before)) {
    return null
  }
  return Math.abs(now) / Math.abs(before) - 1
}

/**
 * Get the index of the bucket of `date` with a binary search. -1 if it is before the first bucket
 */
export function bucketOf(date: Date, buckets: readonly Date[]): number {
  const at = date.getTime()
  let low = 0
  let high = buckets.length - 1
  let found = -1
  while (low <= high) {
    const middle = (low + high) >> 1
    if (buckets[middle]!.getTime() <= at) {
      found = middle
      low = middle + 1
    } else {
      high = middle - 1
    }
  }
  return found
}

/**
 * Sum the records of each bucket. Records before the first bucket are left out
 */
export function bucketSums(
  records: readonly StatisticsRecord[],
  buckets: readonly Date[],
): Money[] {
  const sums = buckets.map(() => ZERO_MONEY)
  for (const record of records) {
    const index = bucketOf(record.datetime, buckets)
    if (index >= 0) {
      sums[index] = addMoney(sums[index]!, record.value)
    }
  }
  return sums
}

/**
 * Get the cash flow of each bucket
 */
export function bucketCashFlow(
  records: readonly StatisticsRecord[],
  buckets: readonly Date[],
): { income: Money[]; expense: Money[]; net: Money[] } {
  const income = buckets.map(() => ZERO_MONEY)
  const expense = buckets.map(() => ZERO_MONEY)
  for (const record of records) {
    const index = bucketOf(record.datetime, buckets)
    if (index < 0) {
      continue
    }
    if (moneySign(record.value) > 0) {
      income[index] = addMoney(income[index]!, record.value)
    } else {
      expense[index] = addMoney(expense[index]!, record.value)
    }
  }
  return {
    income,
    expense,
    net: income.map((value, index) => addMoney(value, expense[index]!)),
  }
}

/**
 * Get the balance at the end of each bucket
 *
 * @param opening Balance at the start of the first bucket
 */
export function balanceSeries(
  opening: Money,
  records: readonly StatisticsRecord[],
  buckets: readonly Date[],
): Money[] {
  const moved = bucketSums(records, buckets)
  const series: Money[] = []
  let balance = opening
  for (const value of moved) {
    balance = addMoney(balance, value)
    series.push(balance)
  }
  return series
}

/**
 * Sum `records` by category, without rolling up to parents
 */
export function totalsByCategory(
  records: readonly StatisticsRecord[],
): Map<string, Money> {
  const totals = new Map<string, Money>()
  for (const record of records) {
    totals.set(
      record.categoryId,
      addMoney(totals.get(record.categoryId) ?? ZERO_MONEY, record.value),
    )
  }
  return totals
}

/**
 * Get the child of `parentId` that `id` is under, or `id` itself if it is a child of `parentId`
 *
 * A missing category, or a category in a cycle, is its own branch, so its records are still counted
 *
 * @param parentId Null for the roots
 * @returns Null if `id` isn't under `parentId`
 */
export function categoryBranch(
  byId: ReadonlyMap<string, schema.Category>,
  id: string,
  parentId: string | null,
): string | null {
  const seen = new Set<string>()
  let branch = id
  while (!seen.has(branch)) {
    seen.add(branch)
    const category = byId.get(branch)
    const above = category?.categoryId ?? null
    if (above === parentId) {
      return branch
    }
    if (!above) {
      // reached a root without passing `parentId`
      return parentId === null ? branch : null
    }
    branch = above
  }
  return null
}

/**
 * Sum the category totals by child of `parentId`
 *
 * @param parentId Null for the roots
 */
export function totalsByBranch(
  totals: ReadonlyMap<string, Money>,
  categories: readonly schema.Category[],
  parentId: string | null,
): Map<string, Money> {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const branches = new Map<string, Money>()
  for (const [id, total] of totals) {
    const branch = categoryBranch(byId, id, parentId)
    if (!branch || branch === parentId) {
      continue
    }
    branches.set(branch, addMoney(branches.get(branch) ?? ZERO_MONEY, total))
  }
  return branches
}

/**
 * Sum `records` by label, and the records without labels separately
 *
 * A record counts for each of its labels, so the totals can exceed the sum of the records
 *
 * @param labelIdsByRecord Label ids by record id
 */
export function totalsByLabel(
  records: readonly StatisticsRecord[],
  labelIdsByRecord: ReadonlyMap<string, ReadonlySet<string>>,
): { byLabel: Map<string, Money>; unlabelled: Money } {
  const byLabel = new Map<string, Money>()
  let unlabelled = ZERO_MONEY
  for (const record of records) {
    const labels = labelIdsByRecord.get(record.id)
    if (!labels || labels.size === 0) {
      unlabelled = addMoney(unlabelled, record.value)
      continue
    }
    for (const id of labels) {
      byLabel.set(id, addMoney(byLabel.get(id) ?? ZERO_MONEY, record.value))
    }
  }
  return { byLabel, unlabelled }
}

/**
 * Get the `count` biggest totals by absolute value, biggest first
 */
export function topTotals(
  totals: ReadonlyMap<string, Money>,
  count: number,
): [string, Money][] {
  return [...totals]
    .sort(
      (one, other) =>
        Math.abs(moneyToNumber(other[1])) - Math.abs(moneyToNumber(one[1])),
    )
    .slice(0, count)
}

/**
 * Get the `count` biggest expenses of `records`, biggest first
 */
export function topExpenses(
  records: readonly StatisticsRecord[],
  count: number,
): StatisticsRecord[] {
  return records
    .filter((record) => moneySign(record.value) < 0)
    .sort((one, other) => moneyToNumber(one.value) - moneyToNumber(other.value))
    .slice(0, count)
}

/**
 * Column of the cash flow table, for income or expense
 */
export interface CashFlowColumn {
  /**
   * How many records are in the column
   */
  count: number
  total: Money
  /**
   * Total divided by the days of the period
   */
  dailyAverage: Money
  recordAverage: Money
}

/**
 * Get the cash flow table of a period, with counts, totals and averages per day and per record
 */
export function cashFlowReport(
  records: readonly StatisticsRecord[],
  range: Range,
): { income: CashFlowColumn; expense: CashFlowColumn; net: Money } {
  const days = rangeDays(range)
  const column = (side: readonly StatisticsRecord[]): CashFlowColumn => {
    const total = side.reduce(
      (sum, record) => addMoney(sum, record.value),
      ZERO_MONEY,
    )
    return {
      count: side.length,
      total,
      dailyAverage: divideMoney(total, days),
      recordAverage: divideMoney(total, side.length),
    }
  }
  const income = column(records.filter((record) => moneySign(record.value) > 0))
  const expense = column(
    records.filter((record) => moneySign(record.value) < 0),
  )
  return { income, expense, net: addMoney(income.total, expense.total) }
}

/**
 * Totals of a records book line, this period and the previous one
 */
export interface BookTotals {
  total: Money
  previous: Money
  /**
   * Change from the previous period, from `changeRatio`
   */
  change: number | null
}

/**
 * Line of the records book: a category, its totals including children, and the lines of its children
 */
export interface BookRow extends BookTotals {
  category: schema.Category
  children: BookRow[]
}

/**
 * Returns true if a category is its own ancestor. Possible because `category_id` isn't a foreign key
 */
function inCycle(
  byId: ReadonlyMap<string, schema.Category>,
  id: string,
): boolean {
  const seen = new Set<string>([id])
  let at = byId.get(id)?.categoryId ?? null
  while (at !== null && !seen.has(at)) {
    seen.add(at)
    at = byId.get(at)?.categoryId ?? null
  }
  return at === id
}

/**
 * Get the records book of a period: every category used in this period or the previous one, split into income and expense, with subtotals and a total
 *
 * The sign of a category's total decides its side, because categories have no type. A zero total uses the previous period's sign
 */
export function recordsBook(
  current: ReadonlyMap<string, Money>,
  previous: ReadonlyMap<string, Money>,
  categories: readonly schema.Category[],
): {
  income: BookRow[]
  expense: BookRow[]
  incomeTotal: BookTotals
  expenseTotal: BookTotals
  grandTotal: BookTotals
} {
  const children = new Map<string, schema.Category[]>()
  const byId = new Map(categories.map((category) => [category.id, category]))
  const roots: schema.Category[] = []
  for (const category of categories) {
    const parent = category.categoryId
    // a category in a cycle becomes a root, so the user can still see and move it
    if (!parent || !byId.has(parent) || inCycle(byId, category.id)) {
      roots.push(category)
      continue
    }
    children.set(parent, [...(children.get(parent) ?? []), category])
  }

  const totals = (category: schema.Category): BookTotals => ({
    total: current.get(category.id) ?? ZERO_MONEY,
    previous: previous.get(category.id) ?? ZERO_MONEY,
    change: null,
  })

  const build = (category: schema.Category): BookRow | null => {
    const own = totals(category)
    const rows = (children.get(category.id) ?? [])
      .map(build)
      .filter((row): row is BookRow => row !== null)
    const total = rows.reduce((sum, row) => addMoney(sum, row.total), own.total)
    const before = rows.reduce(
      (sum, row) => addMoney(sum, row.previous),
      own.previous,
    )
    // skip categories unused in both periods
    if (
      rows.length === 0 &&
      moneySign(total) === 0 &&
      moneySign(before) === 0
    ) {
      return null
    }
    return {
      category,
      total,
      previous: before,
      change: changeRatio(total, before),
      children: rows,
    }
  }

  const lines = roots.map(build).filter((row): row is BookRow => row !== null)

  const side = (row: BookRow) =>
    moneySign(row.total) !== 0 ? moneySign(row.total) : moneySign(row.previous)
  const income = lines.filter((row) => side(row) > 0)
  const expense = lines.filter((row) => side(row) < 0)

  const sum = (rows: BookRow[]): BookTotals => {
    const total = rows.reduce(
      (held, row) => addMoney(held, row.total),
      ZERO_MONEY,
    )
    const before = rows.reduce(
      (held, row) => addMoney(held, row.previous),
      ZERO_MONEY,
    )
    return { total, previous: before, change: changeRatio(total, before) }
  }
  const incomeTotal = sum(income)
  const expenseTotal = sum(expense)
  const grandTotal = sum([...income, ...expense])
  return { income, expense, incomeTotal, expenseTotal, grandTotal }
}

/**
 * Get the balance at the end of the next period, with its planned payments
 *
 * @param starting Current balance
 */
export function projectedBalance(
  starting: Money,
  planned: readonly { value: Money }[],
): { starting: Money; income: Money; expense: Money; final: Money } {
  let income = ZERO_MONEY
  let expense = ZERO_MONEY
  for (const payment of planned) {
    if (moneySign(payment.value) > 0) {
      income = addMoney(income, payment.value)
    } else {
      expense = addMoney(expense, payment.value)
    }
  }
  return {
    starting,
    income,
    expense,
    final: addMoney(starting, addMoney(income, expense)),
  }
}
