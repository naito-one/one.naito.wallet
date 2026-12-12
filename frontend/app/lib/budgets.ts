import { and, eq, inArray } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import {
  ADJUSTMENTS,
  categoryDepth,
  categorySubtree,
  TRANSFERS,
} from './categories'
import {
  addMoney,
  divideMoney,
  moneySign,
  negateMoney,
  subtractMoney,
  ZERO_MONEY,
  type Money,
} from './money'
import { insertLabels, type NewLabel } from './labels'
import { plannedZone } from './planned'
import { deviceZone, occurrencesThrough } from './recurrence'
import type { Range } from './spans'
import { derivedId, newIdKey } from './uuid'

/**
 * Budget with its labels and the amounts it was given over time
 */
export type BudgetWithRules = schema.Budget & {
  labelIds: string[]
  amounts: Pick<schema.BudgetAmount, 'from' | 'value'>[]
}

/**
 * Record or planned occurrence, as budgets see it. `value` is signed, in the main currency
 */
export interface BudgetItem {
  categoryId: string
  value: Money
  datetime: Date
  labelIds: string[]
}

/**
 * What a budget is still expected to spend or receive, spread evenly from `from` to `to`
 *
 * `value` is signed like a record: negative for an expense budget
 */
export interface BudgetSegment {
  budgetId: string
  from: Date
  to: Date
  value: Money
}

/**
 * Get the id of a budget's amount starting at `from`, the same on every device
 *
 * Two devices setting the amount of one period offline write the same row, so they converge
 */
export function budgetAmountId(idKey: Uint8Array, from: Date): string {
  return derivedId(idKey, `amount:${from.toISOString()}`)
}

/**
 * Get the periods of a budget that overlap `from` to `to`, in order
 *
 * Each occurrence of the rule starts a period and the next one ends it. `endDate` cuts the last one short. A budget without a rule has a single period, from its start to its end, and none without an end
 */
export function budgetPeriods(
  budget: schema.Budget,
  from: Date,
  to: Date,
): Range[] {
  const { endDate } = budget
  const stop = endDate && endDate < to ? endDate : to
  const starts = budget.recurrenceRule
    ? occurrencesThrough(
        budget.startDate,
        budget.recurrenceRule,
        plannedZone(budget),
        (date) => date >= stop,
      )
    : [budget.startDate]

  const periods: Range[] = []
  for (const [index, start] of starts.entries()) {
    let end = starts[index + 1] ?? endDate
    if (!end) {
      break
    }
    if (endDate && end > endDate) {
      end = endDate
    }
    if (start >= end) {
      break
    }
    if (end > from && start < to) {
      periods.push({ from: start, to: end })
    }
  }
  return periods
}

/**
 * Get the budget's period containing `date`. Undefined before it starts or after it ends
 */
export function periodAt(budget: schema.Budget, date: Date): Range | undefined {
  return budgetPeriods(budget, date, new Date(date.getTime() + 1))[0]
}

/**
 * Get the period a budget shows: the one containing `now`, else its first before it starts, else its last once it ended. Undefined for a budget with no period
 */
export function shownPeriod(
  budget: schema.Budget,
  now: Date,
): Range | undefined {
  if (budget.startDate > now) {
    return periodAt(budget, budget.startDate)
  }
  if (budget.endDate && budget.endDate <= now) {
    return periodAt(budget, new Date(budget.endDate.getTime() - 1))
  }
  return periodAt(budget, now)
}

/**
 * Get the amount row in effect for a period starting at `periodStart`
 */
export function amountInEffect(
  budget: Pick<BudgetWithRules, 'amounts'>,
  periodStart: Date,
): BudgetWithRules['amounts'][number] | undefined {
  const sorted = [...budget.amounts].sort(
    (a, b) => a.from.getTime() - b.from.getTime(),
  )
  return sorted.findLast((amount) => amount.from <= periodStart) ?? sorted[0]
}

/**
 * Get the amount a budget expects in `period`, as a positive amount
 *
 * That is the latest amount set at or before the start of the period, or the earliest one for periods before every amount
 */
export function periodAmount(
  budget: Pick<BudgetWithRules, 'amounts'>,
  period: Range,
): Money {
  return amountInEffect(budget, period.from)?.value ?? ZERO_MONEY
}

/**
 * Get the part of `value`, spread evenly from `spread.from` to `spread.to`, that falls in `range`
 */
function partWithin(value: Money, spread: Range, range: Range): Money {
  const from = Math.max(spread.from.getTime(), range.from.getTime())
  const to = Math.min(spread.to.getTime(), range.to.getTime())
  const length = spread.to.getTime() - spread.from.getTime()
  if (to <= from || length <= 0) {
    return ZERO_MONEY
  }
  return to - from === length ? value : divideMoney(value, length / (to - from))
}

/**
 * Get the part of a remainder that falls in `range`, signed like the remainder
 */
export function amountWithin(segment: BudgetSegment, range: Range): Money {
  return partWithin(segment.value, segment, range)
}

/**
 * Get what a budget expects over `range`, as a positive amount. A period partly inside the range counts the same part of its amount
 */
export function expectedWithin(budget: BudgetWithRules, range: Range): Money {
  let total = ZERO_MONEY
  for (const period of budgetPeriods(budget, range.from, range.to)) {
    total = addMoney(
      total,
      partWithin(periodAmount(budget, period), period, range),
    )
  }
  return total
}

export interface BudgetMatcher {
  /**
   * Returns true if the budget counts the item
   */
  matches(budget: BudgetWithRules, item: BudgetItem): boolean
  /**
   * Returns true if every item `inner` counts is one `outer` counts too. Of two budgets counting the same items, the first in `compare`'s order is inside the other
   */
  inside(inner: BudgetWithRules, outer: BudgetWithRules): boolean
  /**
   * Order budgets so each one comes before the budgets it is inside. Of two crossing budgets, the first one counts the items they share
   */
  compare(a: BudgetWithRules, b: BudgetWithRules): number
}

/**
 * Build the rules deciding which records and planned occurrences each budget counts
 */
export function budgetMatcher(categories: schema.Category[]): BudgetMatcher {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const excluded = new Set(
    categories
      .filter(({ key }) => key === TRANSFERS || key === ADJUSTMENTS)
      .map(({ id }) => id),
  )
  const subtrees = new Map<string, Set<string>>()
  const subtree = (id: string) => {
    let ids = subtrees.get(id)
    if (!ids) {
      ids = categorySubtree(categories, [id])
      subtrees.set(id, ids)
    }
    return ids
  }
  const depth = (budget: BudgetWithRules) =>
    budget.categoryId ? categoryDepth(byId, budget.categoryId) : 0
  const lengths = new Map<string, number>()
  // we compare the first periods. Months and years vary in length, but never enough to change their order
  const length = (budget: BudgetWithRules) => {
    let held = lengths.get(budget.id)
    if (held === undefined) {
      const first = periodAt(budget, budget.startDate)
      held = first ? first.to.getTime() - first.from.getTime() : Infinity
      lengths.set(budget.id, held)
    }
    return held
  }

  const covers = (outer: BudgetWithRules, inner: BudgetWithRules) =>
    outer.income === inner.income &&
    (!outer.categoryId ||
      (!!inner.categoryId &&
        subtree(outer.categoryId).has(inner.categoryId))) &&
    (outer.labelIds.length === 0 ||
      (inner.labelIds.length > 0 &&
        inner.labelIds.every((id) => outer.labelIds.includes(id))))

  return {
    matches(budget, item) {
      return (
        moneySign(item.value) === (budget.income ? 1 : -1) &&
        !excluded.has(item.categoryId) &&
        (!budget.categoryId ||
          subtree(budget.categoryId).has(item.categoryId)) &&
        (budget.labelIds.length === 0 ||
          item.labelIds.some((id) => budget.labelIds.includes(id)))
      )
    },
    inside(inner, outer) {
      return (
        inner !== outer &&
        covers(outer, inner) &&
        // two budgets on the same records nest in `compare`'s order, the shorter period inside
        (!covers(inner, outer) || compare(inner, outer) < 0)
      )
    },
    compare,
  }

  function compare(a: BudgetWithRules, b: BudgetWithRules) {
    const labelled =
      Number(b.labelIds.length > 0) - Number(a.labelIds.length > 0)
    return (
      labelled ||
      a.labelIds.length - b.labelIds.length ||
      depth(b) - depth(a) ||
      length(a) - length(b) ||
      a.created.getTime() - b.created.getTime() ||
      a.id.localeCompare(b.id)
    )
  }
}

/**
 * Get what a budget's matching items spent or received in `range`, as a positive amount
 */
export function spentIn(
  budget: BudgetWithRules,
  matcher: BudgetMatcher,
  items: BudgetItem[],
  range: Range,
): Money {
  let total = ZERO_MONEY
  for (const item of items) {
    if (
      item.datetime >= range.from &&
      item.datetime < range.to &&
      matcher.matches(budget, item)
    ) {
      total = addMoney(total, item.value)
    }
  }
  return budget.income ? total : negateMoney(total)
}

/**
 * Get what the items a budget counts came to over the 12 months before `now`, scaled to the length of its first period, as a positive amount
 */
export function averageAmount(
  budget: BudgetWithRules,
  matcher: BudgetMatcher,
  items: BudgetItem[],
  now: Date,
): Money {
  const year = {
    from: DateTime.fromJSDate(now).minus({ months: 12 }).toJSDate(),
    to: now,
  }
  const first = periodAt(budget, budget.startDate)
  if (!first) {
    return ZERO_MONEY
  }
  const periods =
    (year.to.getTime() - year.from.getTime()) /
    (first.to.getTime() - first.from.getTime())
  return divideMoney(spentIn(budget, matcher, items, year), periods)
}

/**
 * Work out what each budget is still expected to spend or receive, in every period overlapping `now` to `until`
 *
 * Each item counts once, in the innermost budget matching it. A budget's remainder is its amount, less the items of the budget and of the budgets inside it, less the remainders of those inner budgets. Crossing budgets keep a remainder each, so their total can overestimate
 *
 * @param items Records and planned occurrences of every period overlapping the window, overdue occurrences dated `now`
 */
export function budgetRemainders(
  budgets: BudgetWithRules[],
  matcher: BudgetMatcher,
  items: BudgetItem[],
  now: Date,
  until: Date,
): BudgetSegment[] {
  // a budget comes after every budget inside it, so their remainders are known when it needs them
  const ordered = [...budgets].sort(matcher.compare)
  const owned = new Map<string, BudgetItem[]>(budgets.map(({ id }) => [id, []]))
  for (const item of items) {
    const owner = ordered.find((budget) => matcher.matches(budget, item))
    owned.get(owner?.id ?? '')?.push(item)
  }

  const segments: BudgetSegment[] = []
  for (const budget of ordered) {
    const inner = ordered.filter((other) => matcher.inside(other, budget))
    const counted = [budget, ...inner].flatMap(({ id }) => owned.get(id)!)
    const innerSegments = segments.filter((segment) =>
      inner.some(({ id }) => id === segment.budgetId),
    )
    for (const period of budgetPeriods(budget, now, until)) {
      let remaining = subtractMoney(
        periodAmount(budget, period),
        spentIn(budget, matcher, counted, period),
      )
      for (const segment of innerSegments) {
        const within = amountWithin(segment, period)
        remaining = subtractMoney(
          remaining,
          budget.income ? within : negateMoney(within),
        )
      }
      if (moneySign(remaining) > 0) {
        segments.push({
          budgetId: budget.id,
          from: period.from > now ? period.from : now,
          to: period.to,
          value: budget.income ? remaining : negateMoney(remaining),
        })
      }
    }
  }
  return segments
}

/**
 * Form values of a budget
 */
export interface BudgetInput {
  categoryId: string | null
  labelIds: string[]
  name: string | null
  income: boolean
  /**
   * Amount prefilled on the records added from the budget, as a positive amount. Null for none
   */
  recordValue: Money | null
  startDate: Date
  /**
   * RFC 5545 RRULE without `DTSTART`. Null for a single period, which then needs an end date
   */
  recurrenceRule: string | null
  endDate: Date | null
}

/**
 * Set the labels of `budgetId` to exactly `labelIds`. Removed labels are soft deleted, so every device learns about it
 */
// duplicated from planned.ts, because a version generic over the tables reads worse
async function setLabels(tx: LocalTx, budgetId: string, labelIds: string[]) {
  const existing = await tx
    .select()
    .from(schema.budgetLabels)
    .where(eq(schema.budgetLabels.budgetId, budgetId))
  const wanted = new Set(labelIds)

  const revived = existing
    .filter((row) => wanted.has(row.labelId) && row.deleted)
    .map((row) => row.id)
  if (revived.length > 0) {
    await tx
      .update(schema.budgetLabels)
      .set({ deleted: false })
      .where(inArray(schema.budgetLabels.id, revived))
  }

  const removed = existing
    .filter((row) => !wanted.has(row.labelId) && !row.deleted)
    .map((row) => row.id)
  if (removed.length > 0) {
    await tx
      .update(schema.budgetLabels)
      .set({ deleted: true })
      .where(inArray(schema.budgetLabels.id, removed))
  }

  const held = new Set(existing.map((row) => row.labelId))
  const added = labelIds.filter((labelId) => !held.has(labelId))
  if (added.length > 0) {
    await tx
      .insert(schema.budgetLabels)
      .values(added.map((labelId) => ({ budgetId, labelId })))
  }
}

/**
 * Set the amount a budget expects from `from` on, inside the caller's transaction
 */
async function writeAmount(
  tx: LocalTx,
  budget: Pick<schema.Budget, 'id' | 'idKey'>,
  from: Date,
  value: Money,
) {
  await tx
    .insert(schema.budgetAmounts)
    .values({
      id: budgetAmountId(budget.idKey, from),
      budgetId: budget.id,
      from,
      value,
    })
    .onConflictDoUpdate({
      target: schema.budgetAmounts.id,
      set: { value, deleted: false },
    })
}

/**
 * Store a budget, with its amounts and the labels the user created in its form
 *
 * @returns The new budget's id
 */
export async function createBudget(
  walletId: string,
  input: BudgetInput,
  amounts: BudgetWithRules['amounts'],
  newLabels: NewLabel[],
): Promise<string> {
  return db.transaction(async (tx) => {
    const id = crypto.randomUUID()
    const idKey = newIdKey()
    await insertLabels(tx, walletId, newLabels)
    await tx.insert(schema.budgets).values({
      id,
      walletId,
      categoryId: input.categoryId,
      name: input.name,
      income: input.income,
      recordValue: input.recordValue,
      startDate: input.startDate,
      recurrenceRule: input.recurrenceRule,
      timezone: deviceZone(),
      endDate: input.endDate,
      idKey,
      created: new Date(),
    })
    await setLabels(tx, id, input.labelIds)
    for (const amount of amounts) {
      await writeAmount(tx, { id, idKey }, amount.from, amount.value)
    }
    return id
  })
}

/**
 * Update a budget, its amounts and the labels the user created in its form
 */
export async function updateBudget(
  budget: BudgetWithRules,
  input: BudgetInput,
  amounts: BudgetWithRules['amounts'],
  newLabels: NewLabel[],
): Promise<void> {
  await db.transaction(async (tx) => {
    await insertLabels(tx, budget.walletId, newLabels)
    await tx
      .update(schema.budgets)
      .set({
        categoryId: input.categoryId,
        name: input.name,
        income: input.income,
        recordValue: input.recordValue,
        startDate: input.startDate,
        recurrenceRule: input.recurrenceRule,
        endDate: input.endDate,
      })
      .where(eq(schema.budgets.id, budget.id))
    await setLabels(tx, budget.id, input.labelIds)
    await replaceBudgetAmounts(tx, budget, amounts)
  })
}

/**
 * Replace the amounts of a budget with `amounts`, inside the caller's transaction
 *
 * We only write the amounts that changed. A device saving an amount it loaded earlier would otherwise overwrite another device's change
 */
export async function replaceBudgetAmounts(
  tx: LocalTx,
  budget: BudgetWithRules,
  amounts: BudgetWithRules['amounts'],
): Promise<void> {
  const kept = new Set(amounts.map((amount) => amount.from.getTime()))
  const removed = budget.amounts
    .filter((amount) => !kept.has(amount.from.getTime()))
    .map((amount) => amount.from)
  if (removed.length > 0) {
    await tx
      .update(schema.budgetAmounts)
      .set({ deleted: true })
      .where(
        and(
          eq(schema.budgetAmounts.budgetId, budget.id),
          inArray(schema.budgetAmounts.from, removed),
        ),
      )
  }
  const before = new Map(
    budget.amounts.map((amount) => [amount.from.getTime(), amount.value]),
  )
  for (const amount of amounts) {
    const previous = before.get(amount.from.getTime())
    if (
      previous === undefined ||
      moneySign(subtractMoney(previous, amount.value)) !== 0
    ) {
      await writeAmount(tx, budget, amount.from, amount.value)
    }
  }
}

/**
 * Soft delete budgets, their labels and their amounts, inside the caller's transaction
 */
export async function removeBudgets(tx: LocalTx, ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return
  }
  await tx
    .update(schema.budgets)
    .set({ deleted: true })
    .where(inArray(schema.budgets.id, ids))
  await tx
    .update(schema.budgetLabels)
    .set({ deleted: true })
    .where(inArray(schema.budgetLabels.budgetId, ids))
  await tx
    .update(schema.budgetAmounts)
    .set({ deleted: true })
    .where(inArray(schema.budgetAmounts.budgetId, ids))
}

/**
 * Soft delete a budget, its labels and its amounts
 */
export async function deleteBudget(budget: schema.Budget): Promise<void> {
  await db.transaction((tx) => removeBudgets(tx, [budget.id]))
}
