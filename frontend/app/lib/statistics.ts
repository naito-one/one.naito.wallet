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
 * A record as the statistics queries select it, which is the fields every aggregate reads and nothing more
 *
 * The page's query selects these six columns rather than whole rows, because the rows of a year of records are what it holds in memory to answer a filter without reopening the query (docs/decisions.md)
 */
export type StatisticsRecord = Pick<
  schema.Record,
  'id' | 'accountId' | 'categoryId' | 'value' | 'datetime'
>

/**
 * What moved over a period, each side of zero on its own
 */
export interface CashFlow {
  /**
   * What came in, which is positive or nothing
   */
  income: Money
  /**
   * What went out, which is negative or nothing, so that the two sides add up to the net
   */
  expense: Money
  /**
   * The two sides together, which is what the period was worth
   */
  net: Money
}

/**
 * What came in and what went out over `records`
 *
 * A record worth nothing is on neither side, the way the sign filter reads one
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
 * How much more or less money moved than in the period before, as a share of what moved then, or null where no share describes it
 *
 * The amounts are read by how much money they are and not by which side of zero they are on, so spending 50 after spending 100 is a fall of a half rather than a rise of one. There is no share to give when the period before held nothing to compare against, or when the two periods are on opposite sides of zero: a period that spent 100 and one that earned 50 did not change by a share of anything.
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
 * Which bucket `date` falls in, as an index into `buckets`, or -1 when it is before the first one
 *
 * A binary search rather than a scan, since every record of the period is placed one by one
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
 * What each bucket of `buckets` is worth, in the same order
 *
 * A record no bucket covers is left out rather than folded into the first one, so a chart of a period never shows money from before it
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
 * What came in and what went out in each bucket, in the same order as `buckets`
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
 * What the accounts hold at the end of each bucket, in the same order as `buckets`
 *
 * @param opening What they held when the first bucket started, which the records of the period do not say: a balance is every record ever written and not only the ones on screen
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
 * What each category is worth over `records`, under the category each record names and nothing above it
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
 * The category under `parentId` that `id` hangs under, or `id` itself where it is one of them, which is what rolls a total up a level
 *
 * A category the wallet no longer holds is a branch of its own, so its records are still counted. So is one caught in a cycle another device wrote, which the walk passes once
 *
 * @param parentId The category whose children the branches are, or null for the roots
 * @returns Null where the line of `id` does not lead to `parentId` at all, which is a category filed somewhere else entirely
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
      // the line ran out before reaching the category asked for, so this one is not under it
      return parentId === null ? branch : null
    }
    branch = above
  }
  return null
}

/**
 * What each branch under `parentId` is worth, which is every total of a category on its line
 *
 * @param parentId The category whose children the branches are, or null for the roots, which is what the chart shows before the user opens anything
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
    // the category asked for is not a branch of itself: opening it shows what is under it
    if (!branch || branch === parentId) {
      continue
    }
    branches.set(branch, addMoney(branches.get(branch) ?? ZERO_MONEY, total))
  }
  return branches
}

/**
 * What each label is worth over `records`, with the records carrying none of them on their own
 *
 * A record counts under every label it carries, so the totals add up to more than the records are worth where the user labels a record twice
 *
 * @param labelIdsByRecord The labels each record carries, by its id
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
 * The `count` biggest totals, biggest first, read by how much money moved rather than by which side of zero it is on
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
 * The `count` biggest outflows of `records`, biggest first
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
 * One column of the cash flow table, which is one side of zero over the period
 */
export interface CashFlowColumn {
  /**
   * How many records are on this side
   */
  count: number
  total: Money
  /**
   * The total over how many days the period covers, which stays a day whatever the period is
   */
  dailyAverage: Money
  recordAverage: Money
}

/**
 * The cash flow table of a period: how many records each side holds, what they are worth, and what that is per day and per record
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
 * What one line of the records book is worth, this period and the one before
 */
export interface BookTotals {
  total: Money
  previous: Money
  /**
   * How much more or less moved than in the period before, or null where no share describes it
   */
  change: number | null
}

/**
 * One line of the records book: a category, what it and everything under it are worth, and the lines under it
 */
export interface BookRow extends BookTotals {
  category: schema.Category
  children: BookRow[]
}

/**
 * Whether the line up from a category comes back to the category itself, which nothing stops another device from writing since `category_id` is not a foreign key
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
 * The records book of a period: every category that held something in it or in the period before, by side of zero, with a subtotal for each side and a grand total
 *
 * The side a line is filed under is the side its own total is on, and the side of the period before where this one is worth nothing, so a category the user stopped using stays where it was rather than moving to the other side. Nothing says a category is for income or for expenses, which is why the sign of the total is what decides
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
    // a category caught in a cycle another device wrote is filed as a root, so it is still a line the user can see and move, rather than one no walk down the tree ever reaches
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

  // a line is worth its own records and everything filed under it, which is what the user opens it to take apart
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
    // a category nothing was filed under in either period is not a line the user has any use for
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

  // the side of the line's own total, falling back to the period before for a line that is worth nothing this period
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
 * What the balance at the end of the next period would be, taking the planned payments that fall in it
 *
 * @param starting What the accounts hold now, which is where the projection starts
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
