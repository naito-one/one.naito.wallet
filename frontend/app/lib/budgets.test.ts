import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  amountWithin,
  availableIn,
  averageAmount,
  budgetAmountId,
  budgetMatcher,
  budgetPeriods,
  budgetRemainders,
  expectedWithin,
  periodAmount,
  replaceBudgetAmounts,
  spentIn,
  type BudgetItem,
  type BudgetWithRules,
} from './budgets'
import { ADJUSTMENTS, TRANSFERS } from './categories'
import { addMoney, moneyToNumber, ZERO_MONEY, type Money } from './money'

const WALLET = '00000000-0000-4000-8000-000000000001'

function category(
  id: string,
  parent: string | null = null,
  key: string | null = null,
): schema.Category {
  return {
    id,
    walletId: WALLET,
    categoryId: parent,
    name: id,
    color: '#000000',
    icon: 'x',
    key,
    opTime: new Date(0),
    deleted: false,
  }
}

const FOOD = 'food'
const RESTAURANTS = 'restaurants'
const HOUSING = 'housing'
const SALARY = 'salary'
const CATEGORIES = [
  category(FOOD),
  category(RESTAURANTS, FOOD),
  category(HOUSING),
  category(SALARY),
  category('transfers', null, TRANSFERS),
  category('adjustments', null, ADJUSTMENTS),
]

const JAPAN = 'japan'
const WORK = 'work'

let ids = 0

function budget(
  input: Partial<BudgetWithRules> & { amount?: string } = {},
): BudgetWithRules {
  const { amount, ...rest } = input
  ids++
  const startDate = rest.startDate ?? new Date('2026-01-01T00:00:00.000Z')
  return {
    id: `00000000-0000-4000-8000-${String(ids).padStart(12, '0')}`,
    walletId: WALLET,
    categoryId: null,
    name: null,
    income: false,
    recordValue: null,
    startDate,
    recurrenceRule: 'FREQ=MONTHLY',
    rollover: false,
    timezone: null,
    endDate: null,
    idKey: new Uint8Array(32),
    created: new Date(ids),
    opTime: new Date(0),
    deleted: false,
    labelIds: [],
    amounts: amount ? [{ from: startDate, value: amount }] : [],
    ...rest,
  }
}

function item(
  value: string,
  datetime: string,
  categoryId: string = FOOD,
  labelIds: string[] = [],
): BudgetItem {
  return { categoryId, value, datetime: new Date(datetime), labelIds }
}

/**
 * Sum of the remainders falling between two dates, as a positive amount
 */
function remainingBetween(
  segments: ReturnType<typeof budgetRemainders>,
  from: string,
  to: string,
  budgetId?: string,
): number {
  let total: Money = ZERO_MONEY
  for (const segment of segments) {
    if (!budgetId || segment.budgetId === budgetId) {
      total = addMoney(
        total,
        amountWithin(segment, { from: new Date(from), to: new Date(to) }),
      )
    }
  }
  return Math.abs(moneyToNumber(total))
}

const matcher = budgetMatcher(CATEGORIES)

const NOW = new Date('2026-12-11T00:00:00.000Z')
const END = new Date('2027-01-01T00:00:00.000Z')

describe('budget periods', () => {
  it('cuts a monthly budget from the 1st into calendar months', () => {
    expect(
      budgetPeriods(
        budget(),
        new Date('2026-11-15T00:00:00.000Z'),
        new Date('2026-12-15T00:00:00.000Z'),
      ),
    ).toEqual([
      {
        from: new Date('2026-11-01T00:00:00.000Z'),
        to: new Date('2026-12-01T00:00:00.000Z'),
      },
      {
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2027-01-01T00:00:00.000Z'),
      },
    ])
  })

  it('cuts the last period at the end date', () => {
    const ending = budget({ endDate: new Date('2026-12-20T00:00:00.000Z') })
    expect(budgetPeriods(ending, NOW, new Date('2027-03-01'))).toEqual([
      {
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-20T00:00:00.000Z'),
      },
    ])
  })

  it('gives a budget without recurrence one period from its start to its end', () => {
    const trip = budget({
      recurrenceRule: null,
      startDate: new Date('2027-04-01T00:00:00.000Z'),
      endDate: new Date('2027-04-15T00:00:00.000Z'),
    })
    expect(budgetPeriods(trip, NOW, new Date('2028-01-01'))).toEqual([
      {
        from: new Date('2027-04-01T00:00:00.000Z'),
        to: new Date('2027-04-15T00:00:00.000Z'),
      },
    ])
  })

  it('has no period before its start', () => {
    const later = budget({ startDate: new Date('2027-02-01T00:00:00.000Z') })
    expect(budgetPeriods(later, NOW, END)).toEqual([])
  })
})

describe('budget amounts', () => {
  const changed = budget({
    amounts: [
      { from: new Date('2026-01-01T00:00:00.000Z'), value: '600' },
      { from: new Date('2026-06-01T00:00:00.000Z'), value: '700' },
    ],
  })

  it('uses the latest amount set at or before the start of the period', () => {
    const [june] = budgetPeriods(
      changed,
      new Date('2026-06-10'),
      new Date('2026-06-11'),
    )
    const [may] = budgetPeriods(
      changed,
      new Date('2026-05-10'),
      new Date('2026-05-11'),
    )
    expect(moneyToNumber(periodAmount(changed, june!))).toBe(700)
    expect(moneyToNumber(periodAmount(changed, may!))).toBe(600)
  })

  it('uses the earliest amount for periods before every amount', () => {
    const moved = budget({
      startDate: new Date('2025-01-01T00:00:00.000Z'),
      amounts: changed.amounts,
    })
    const [period] = budgetPeriods(
      moved,
      new Date('2025-03-10'),
      new Date('2025-03-11'),
    )
    expect(moneyToNumber(periodAmount(moved, period!))).toBe(600)
  })

  it('gives every device the same id for the amount of a period', () => {
    const key = new Uint8Array(32).fill(7)
    const from = new Date('2026-12-01T00:00:00.000Z')
    expect(budgetAmountId(key, from)).toBe(budgetAmountId(key, from))
    expect(budgetAmountId(key, from)).not.toBe(
      budgetAmountId(key, new Date('2027-01-01T00:00:00.000Z')),
    )
  })
})

describe('budget matching', () => {
  it('counts only records of the budget sign', () => {
    const groceries = budget({ categoryId: FOOD })
    expect(matcher.matches(groceries, item('-10', '2026-12-02'))).toBe(true)
    expect(matcher.matches(groceries, item('10', '2026-12-02'))).toBe(false)
    const tips = budget({ categoryId: SALARY, income: true })
    expect(matcher.matches(tips, item('10', '2026-12-02', SALARY))).toBe(true)
  })

  it('counts records in the categories under the budget category', () => {
    const food = budget({ categoryId: FOOD })
    expect(matcher.matches(food, item('-10', '2026-12-02', RESTAURANTS))).toBe(
      true,
    )
    expect(matcher.matches(food, item('-10', '2026-12-02', HOUSING))).toBe(
      false,
    )
  })

  it('counts records carrying any one of the budget labels', () => {
    const trips = budget({ labelIds: [JAPAN, WORK] })
    expect(
      matcher.matches(trips, item('-10', '2026-12-02', HOUSING, [WORK])),
    ).toBe(true)
    expect(matcher.matches(trips, item('-10', '2026-12-02', HOUSING))).toBe(
      false,
    )
  })

  it('leaves transfers and adjustments out of a global budget', () => {
    const everything = budget()
    expect(
      matcher.matches(everything, item('-10', '2026-12-02', HOUSING)),
    ).toBe(true)
    expect(
      matcher.matches(everything, item('-10', '2026-12-02', 'transfers')),
    ).toBe(false)
    expect(
      matcher.matches(everything, item('-10', '2026-12-02', 'adjustments')),
    ).toBe(false)
  })
})

describe('budget figures', () => {
  it('sums what the matching records spent in a range, as a positive amount', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const records = [
      item('-100', '2026-12-02'),
      item('-50', '2026-12-05', RESTAURANTS),
      item('-70', '2026-12-05', HOUSING),
      item('-30', '2026-11-30'),
    ]
    expect(
      moneyToNumber(
        spentIn(food, matcher, records, {
          from: new Date('2026-12-01T00:00:00.000Z'),
          to: END,
        }),
      ),
    ).toBe(150)
  })

  it('scales the expected amount to the part of each period inside the range', () => {
    const food = budget({ categoryId: FOOD, amount: '620' })
    // 10 of December's 31 days
    expect(
      moneyToNumber(
        expectedWithin(food, matcher, [], {
          from: new Date('2026-12-01T00:00:00.000Z'),
          to: new Date('2026-12-11T00:00:00.000Z'),
        }),
      ),
    ).toBeCloseTo(200)
  })

  it('scales what the budget counted over the last 12 months to its first period', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const items = [
      item('-1200', '2025-11-15T00:00:00.000Z'),
      item('-600', '2026-06-15T00:00:00.000Z'),
      item('-600', '2026-11-15T00:00:00.000Z'),
    ]
    const now = new Date('2026-12-01T00:00:00.000Z')
    // the first period is January, 31 days
    expect(moneyToNumber(averageAmount(food, matcher, items, now))).toBeCloseTo(
      (1200 * 31) / 365,
    )
  })
})

describe('budget remainders', () => {
  it('spreads what is left of the current period from now to its end', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const segments = budgetRemainders(
      [food],
      matcher,
      [item('-400', '2026-12-05')],
      NOW,
      END,
    )
    expect(remainingBetween(segments, '2026-12-11', '2027-01-01')).toBeCloseTo(
      200,
    )
    // 10 of the 21 days left
    expect(remainingBetween(segments, '2026-12-11', '2026-12-21')).toBeCloseTo(
      (200 * 10) / 21,
    )
  })

  it('leaves nothing once the period spent more than expected', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const segments = budgetRemainders(
      [food],
      matcher,
      [item('-700', '2026-12-05')],
      NOW,
      END,
    )
    expect(remainingBetween(segments, '2026-12-11', '2027-01-01')).toBe(0)
  })

  it('takes planned payments of the period out of what is left', () => {
    const housing = budget({ categoryId: HOUSING, amount: '2000' })
    const segments = budgetRemainders(
      [housing],
      matcher,
      [item('-1500', '2026-12-25', HOUSING)],
      NOW,
      END,
    )
    expect(remainingBetween(segments, '2026-12-11', '2027-01-01')).toBeCloseTo(
      500,
    )
  })

  it('counts a nested budget inside the budget around it', () => {
    const cases = [
      { inner: '0', total: 1000 },
      { inner: '-400', total: 600 },
      { inner: '-600', total: 400 },
    ]
    for (const { inner, total } of cases) {
      const food = budget({ categoryId: FOOD, amount: '1000' })
      const restaurants = budget({ categoryId: RESTAURANTS, amount: '400' })
      const segments = budgetRemainders(
        [food, restaurants],
        matcher,
        [item(inner, '2026-12-05', RESTAURANTS)],
        new Date('2026-12-01T00:00:00.000Z'),
        END,
      )
      expect(
        remainingBetween(segments, '2026-12-01', '2027-01-01'),
      ).toBeCloseTo(total)
    }
  })

  it('measures a weekly budget inside a monthly one over the days they share', () => {
    const food = budget({ categoryId: FOOD, amount: '1000' })
    // weeks from Monday November 30th
    const restaurants = budget({
      categoryId: RESTAURANTS,
      amount: '70',
      recurrenceRule: 'FREQ=WEEKLY',
      startDate: new Date('2026-11-30T00:00:00.000Z'),
    })
    const segments = budgetRemainders(
      [food, restaurants],
      matcher,
      [],
      new Date('2026-12-01T00:00:00.000Z'),
      END,
    )
    // the restaurants' remainder up to the end of December stays inside the 1000 of food
    expect(remainingBetween(segments, '2026-12-01', '2027-01-01')).toBeCloseTo(
      1000,
    )
  })

  it('counts the shorter of two budgets on the same records inside the longer one', () => {
    const monthly = budget({ categoryId: FOOD, amount: '400' })
    const yearly = budget({
      categoryId: FOOD,
      amount: '5000',
      recurrenceRule: 'FREQ=YEARLY',
    })
    const segments = budgetRemainders(
      [yearly, monthly],
      matcher,
      [item('-100', '2026-12-05')],
      NOW,
      END,
    )
    expect(remainingBetween(segments, '2026-12-11', '2027-01-01')).toBeCloseTo(
      4900,
    )
  })

  it('counts a record once, in the budget with labels, when two budgets cross', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const trip = budget({ labelIds: [JAPAN], amount: '1000' })
    const segments = budgetRemainders(
      [food, trip],
      matcher,
      [item('-300', '2026-12-05', RESTAURANTS, [JAPAN])],
      NOW,
      END,
    )
    expect(
      remainingBetween(segments, '2026-12-11', '2027-01-01', trip.id),
    ).toBeCloseTo(700)
    expect(
      remainingBetween(segments, '2026-12-11', '2027-01-01', food.id),
    ).toBeCloseTo(600)
  })

  it('counts a global budget around every budget of its sign', () => {
    const everything = budget({ amount: '3000' })
    const food = budget({ categoryId: FOOD, amount: '600' })
    const segments = budgetRemainders(
      [everything, food],
      matcher,
      [item('-1000', '2026-12-05', HOUSING)],
      NOW,
      END,
    )
    expect(remainingBetween(segments, '2026-12-11', '2027-01-01')).toBeCloseTo(
      2000,
    )
  })

  it('projects income budgets as income', () => {
    const tips = budget({ categoryId: SALARY, income: true, amount: '500' })
    const [segment] = budgetRemainders([tips], matcher, [], NOW, END)
    expect(moneyToNumber(segment!.value)).toBeCloseTo(500)
  })

  it('makes expense remainders negative', () => {
    const food = budget({ categoryId: FOOD, amount: '600' })
    const [segment] = budgetRemainders([food], matcher, [], NOW, END)
    expect(moneyToNumber(segment!.value)).toBeCloseTo(-600)
  })
})

/**
 * Calendar month counted from January 2026 at 0, negative before it
 */
function month(index: number): { from: Date; to: Date } {
  const at = (n: number) => new Date(Date.UTC(2026, n, 1))
  return { from: at(index), to: at(index + 1) }
}

/**
 * Expense of `value` in the middle of the month `index`, counted as in `month`
 */
function spentInMonth(
  value: number,
  index: number,
  categoryId: string = FOOD,
): BudgetItem {
  const { from } = month(index)
  return item(
    String(-value),
    new Date(from.getTime() + 14 * 86_400_000).toISOString(),
    categoryId,
  )
}

function available(
  rolling: BudgetWithRules,
  items: BudgetItem[],
  period: { from: Date; to: Date },
): number {
  return moneyToNumber(availableIn(rolling, matcher, items, period))
}

describe('budget rollover', () => {
  it('adds what earlier periods left or overspent to what a period has', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    const items = [spentInMonth(200, 0), spentInMonth(400, 1)]
    expect(available(food, items, month(1))).toBeCloseTo(400)
    expect(available(food, items, month(2))).toBeCloseTo(300)
  })

  it('lets a period start below zero after overspending', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    expect(available(food, [spentInMonth(700, 0)], month(1))).toBeCloseTo(-100)
  })

  it('starts carrying again from a new amount', () => {
    const food = budget({
      categoryId: FOOD,
      rollover: true,
      amounts: [
        { from: month(0).from, value: '300' },
        { from: month(2).from, value: '400' },
      ],
    })
    expect(available(food, [], month(2))).toBeCloseTo(400)
    expect(available(food, [], month(3))).toBeCloseTo(800)
  })

  it('carries what periods of the last two years left, and nothing older', () => {
    const food = budget({
      categoryId: FOOD,
      amount: '300',
      rollover: true,
      startDate: new Date('2023-01-01T00:00:00.000Z'),
    })
    // January 2023 spends nothing, every month after it spends its amount
    const items = Array.from({ length: 24 }, (_, index) =>
      spentInMonth(300, index - 35),
    )
    // January 2025 counts back to January 2023, February 2025 to February 2023
    expect(available(food, items, month(-12))).toBeCloseTo(600)
    expect(available(food, items, month(-11))).toBeCloseTo(300)
  })

  it('carries nothing when rollover is off or the budget has a single period', () => {
    const fixed = budget({ categoryId: FOOD, amount: '300' })
    expect(available(fixed, [], month(1))).toBeCloseTo(300)
    const once = budget({
      categoryId: FOOD,
      amount: '300',
      rollover: true,
      recurrenceRule: null,
      endDate: month(0).to,
    })
    expect(available(once, [], month(0))).toBeCloseTo(300)
  })

  it('carries what a nested budget overspent in both budgets', () => {
    const food = budget({ categoryId: FOOD, amount: '600', rollover: true })
    const restaurants = budget({
      categoryId: RESTAURANTS,
      amount: '200',
      rollover: true,
    })
    const items = [spentInMonth(250, 0, RESTAURANTS), spentInMonth(400, 0)]
    expect(available(restaurants, items, month(1))).toBeCloseTo(150)
    expect(available(food, items, month(1))).toBeCloseTo(550)
  })

  it('expects more income after a period received less than expected', () => {
    const salary = budget({
      categoryId: SALARY,
      income: true,
      amount: '1000',
      rollover: true,
    })
    const items = [item('900', month(0).from.toISOString(), SALARY)]
    expect(available(salary, items, month(1))).toBeCloseTo(1100)
  })

  it('adds the carry into the first period of a range to what the range expected', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    const expected = expectedWithin(food, matcher, [spentInMonth(200, 0)], {
      from: month(1).from,
      to: month(4).from,
    })
    expect(moneyToNumber(expected)).toBeCloseTo(1000)
  })
})

describe('budget rollover remainders', () => {
  // every month of 2026 before December spends its 300, except November which spends nothing
  const year = Array.from({ length: 10 }, (_, index) =>
    spentInMonth(300, index),
  )
  const december = month(11)

  it('spreads what earlier periods left over the window', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    const oneMonth = budgetRemainders(
      [food],
      matcher,
      year,
      december.from,
      december.to,
    )
    expect(remainingBetween(oneMonth, '2026-12-01', '2027-01-01')).toBeCloseTo(
      600,
    )

    const twelveMonths = budgetRemainders(
      [food],
      matcher,
      year,
      december.from,
      month(22).to,
    )
    expect(
      remainingBetween(twelveMonths, '2026-12-01', '2027-12-01'),
    ).toBeCloseTo(3900)
    // the carry of 300 spreads over 365 days, 31 of them in January
    expect(
      remainingBetween(twelveMonths, '2027-01-01', '2027-02-01'),
    ).toBeCloseTo(300 + (300 * 31) / 365)
  })

  it('takes what the current period overspends out of the later periods', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    const items = [...year, spentInMonth(300, 10), spentInMonth(700, 11)]
    const segments = budgetRemainders(
      [food],
      matcher,
      items,
      new Date('2026-12-20T00:00:00.000Z'),
      month(13).to,
    )
    expect(remainingBetween(segments, '2026-12-20', '2027-01-01')).toBe(0)
    expect(remainingBetween(segments, '2027-01-01', '2027-03-01')).toBeCloseTo(
      200,
    )
  })

  it('projects nothing once the overspending carried exceeds what the later periods expect', () => {
    const food = budget({ categoryId: FOOD, amount: '300', rollover: true })
    const items = [...year, spentInMonth(1500, 10)]
    const segments = budgetRemainders(
      [food],
      matcher,
      items,
      december.from,
      month(13).to,
    )
    expect(remainingBetween(segments, '2026-12-01', '2027-03-01')).toBe(0)
  })

  it('keeps the carry out of the periods after a new amount', () => {
    const food = budget({
      categoryId: FOOD,
      rollover: true,
      amounts: [
        { from: month(0).from, value: '300' },
        { from: month(12).from, value: '300' },
      ],
    })
    const segments = budgetRemainders(
      [food],
      matcher,
      year,
      december.from,
      month(13).to,
    )
    expect(remainingBetween(segments, '2026-12-01', '2027-01-01')).toBeCloseTo(
      600,
    )
    expect(remainingBetween(segments, '2027-01-01', '2027-03-01')).toBeCloseTo(
      600,
    )
  })
})

describe('replaceBudgetAmounts', () => {
  let database: TestDatabase

  beforeAll(async () => {
    database = await createTestDatabase()
  })

  afterAll(async () => {
    await database.close()
  })

  afterEach(async () => {
    await database.truncate()
  })

  const JANUARY = new Date('2026-01-01T00:00:00Z')
  const FEBRUARY = new Date('2026-02-01T00:00:00Z')
  const MARCH = new Date('2026-03-01T00:00:00Z')

  async function storedBudget(
    amounts: BudgetWithRules['amounts'],
  ): Promise<BudgetWithRules> {
    const stored = {
      id: crypto.randomUUID(),
      walletId: WALLET,
      categoryId: null,
      name: null,
      income: false,
      recordValue: null,
      startDate: JANUARY,
      recurrenceRule: 'FREQ=MONTHLY',
      timezone: 'UTC',
      endDate: null,
      idKey: new Uint8Array(32),
      created: JANUARY,
    }
    await database.db.insert(schema.budgets).values(stored)
    const [row] = await database.db
      .select()
      .from(schema.budgets)
      .where(eq(schema.budgets.id, stored.id))
    const budget = { ...row!, labelIds: [], amounts: [] }
    await database.db.transaction((tx) =>
      replaceBudgetAmounts(tx, budget, amounts),
    )
    return { ...budget, amounts }
  }

  async function amountsOf(budget: BudgetWithRules) {
    const rows = await database.db
      .select()
      .from(schema.budgetAmounts)
      .where(eq(schema.budgetAmounts.budgetId, budget.id))
      .orderBy(schema.budgetAmounts.from)
    return rows
      .filter((row) => !row.deleted)
      .map((row) => [row.from.toISOString(), moneyToNumber(row.value)])
  }

  it('keeps the given amounts and deletes the others', async () => {
    const budget = await storedBudget([
      { from: JANUARY, value: '100' },
      { from: FEBRUARY, value: '200' },
    ])
    await database.db.transaction((tx) =>
      replaceBudgetAmounts(tx, budget, [
        { from: JANUARY, value: '150' },
        { from: MARCH, value: '300' },
      ]),
    )
    expect(await amountsOf(budget)).toEqual([
      [JANUARY.toISOString(), 150],
      [MARCH.toISOString(), 300],
    ])
  })

  it('leaves an amount the user did not change to what another device wrote since', async () => {
    const budget = await storedBudget([{ from: JANUARY, value: '100' }])
    await database.db
      .update(schema.budgetAmounts)
      .set({ value: '120' })
      .where(eq(schema.budgetAmounts.budgetId, budget.id))
    await database.db.transaction((tx) =>
      replaceBudgetAmounts(tx, budget, [
        { from: JANUARY, value: '100' },
        { from: MARCH, value: '300' },
      ]),
    )
    expect(await amountsOf(budget)).toEqual([
      [JANUARY.toISOString(), 120],
      [MARCH.toISOString(), 300],
    ])
  })
})
