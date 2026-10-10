import { describe, expect, it } from 'vitest'
import { DateTime, Settings } from 'luxon'
import * as schema from '~/db/schema'
import type { Money } from './money'
import {
  balanceSeries,
  bucketCashFlow,
  bucketOf,
  bucketSums,
  cashFlow,
  cashFlowReport,
  changeRatio,
  recordsBook,
  topExpenses,
  topTotals,
  totalsByBranch,
  totalsByCategory,
  totalsByLabel,
  type StatisticsRecord,
} from './statistics'
import { bucketsOf, type Range } from './spans'

// the buckets below are named by the day they start on, which only names one instant each if the zone the test runs in is fixed
Settings.defaultZone = 'Europe/Zurich'

const FOOD = '00000000-0000-4000-8000-0000000000f1'
const GROCERIES = '00000000-0000-4000-8000-0000000000f2'
const RESTAURANTS = '00000000-0000-4000-8000-0000000000f3'
const SALARY = '00000000-0000-4000-8000-0000000000e1'
const LABEL = '00000000-0000-4000-8000-0000000000b1'
const OTHER_LABEL = '00000000-0000-4000-8000-0000000000b2'

let next = 0

function record(
  value: string,
  datetime: string,
  overrides: Partial<StatisticsRecord> = {},
): StatisticsRecord {
  return {
    id: `record-${next++}`,
    accountId: '00000000-0000-4000-8000-00000000000a',
    categoryId: FOOD,
    value: value as Money,
    datetime: DateTime.fromISO(datetime).toJSDate(),
    ...overrides,
  }
}

function category(
  id: string,
  name: string,
  categoryId: string | null = null,
): schema.Category {
  return {
    id,
    walletId: '00000000-0000-4000-8000-00000000000w',
    categoryId,
    name,
    color: '',
    icon: '',
    key: null,
    created: new Date(),
    opTime: new Date(),
    deleted: false,
  } as schema.Category
}

const CATEGORIES = [
  category(FOOD, 'Food'),
  category(GROCERIES, 'Groceries', FOOD),
  category(RESTAURANTS, 'Restaurants', GROCERIES),
  category(SALARY, 'Salary'),
]

function range(from: string, to: string): Range {
  return {
    from: DateTime.fromISO(from).toJSDate(),
    to: DateTime.fromISO(to).toJSDate(),
  }
}

describe('cashFlow', () => {
  it('sums what came in and what went out, and nets the two', () => {
    const flow = cashFlow([
      record('100.0000', '2026-03-02'),
      record('-30.0000', '2026-03-03'),
      record('-20.0000', '2026-03-04'),
    ])

    expect(flow.income).toBe('100.0000')
    expect(flow.expense).toBe('-50.0000')
    expect(flow.net).toBe('50.0000')
  })

  it('counts a record worth nothing on neither side', () => {
    const flow = cashFlow([record('0.0000', '2026-03-02')])

    expect(flow.income).toBe('0.0000')
    expect(flow.expense).toBe('0.0000')
  })

  it('reads no records as nothing on either side rather than as no answer', () => {
    expect(cashFlow([])).toEqual({
      income: '0.0000',
      expense: '0.0000',
      net: '0.0000',
    })
  })
})

describe('changeRatio', () => {
  it('reads a rise as a share of what the period before held', () => {
    expect(changeRatio('150.0000' as Money, '100.0000' as Money)).toBe(0.5)
  })

  it('reads a fall as a negative share', () => {
    expect(changeRatio('50.0000' as Money, '100.0000' as Money)).toBe(-0.5)
  })

  it('measures against how much the period before held and not against its sign, so spending less than before is a fall', () => {
    // both periods are outflows, and -50 after -100 is half as much money gone
    expect(changeRatio('-50.0000' as Money, '-100.0000' as Money)).toBe(-0.5)
  })

  it('has no share to give when the period before held nothing', () => {
    expect(changeRatio('50.0000' as Money, '0.0000' as Money)).toBe(null)
  })

  it('has no share to give when the two periods are on opposite sides of zero, since no percentage describes that', () => {
    // a period that spent 100 and one that earned 50 did not change by a share of anything: the chart says which side each is on instead
    expect(changeRatio('50.0000' as Money, '-100.0000' as Money)).toBe(null)
  })
})

describe('bucketOf', () => {
  const buckets = bucketsOf(range('2026-03-01', '2026-03-05'), 'day')

  it('finds the bucket a date falls in', () => {
    expect(
      bucketOf(DateTime.fromISO('2026-03-03T18:00').toJSDate(), buckets),
    ).toBe(2)
  })

  it('finds the bucket a date starting one falls in', () => {
    expect(bucketOf(buckets[1]!, buckets)).toBe(1)
  })

  it('finds no bucket for a date before the first one', () => {
    expect(bucketOf(DateTime.fromISO('2026-02-28').toJSDate(), buckets)).toBe(
      -1,
    )
  })

  it('finds the last bucket for a date past every one of them', () => {
    // the range the buckets came from ends where the last one does, so nothing the caller passes is past them
    expect(bucketOf(DateTime.fromISO('2026-03-09').toJSDate(), buckets)).toBe(3)
  })

  it('finds no bucket at all when there are none', () => {
    expect(bucketOf(new Date(), [])).toBe(-1)
  })
})

describe('bucketSums', () => {
  const buckets = bucketsOf(range('2026-03-01', '2026-03-04'), 'day')

  it('sums the records of each bucket, and writes nothing for a bucket with none', () => {
    const sums = bucketSums(
      [
        record('10.0000', '2026-03-01T08:00'),
        record('5.0000', '2026-03-01T20:00'),
        record('-3.0000', '2026-03-03T12:00'),
      ],
      buckets,
    )

    expect(sums).toEqual(['15.0000', '0.0000', '-3.0000'])
  })

  it('leaves out a record no bucket covers', () => {
    expect(bucketSums([record('10.0000', '2026-02-20')], buckets)).toEqual([
      '0.0000',
      '0.0000',
      '0.0000',
    ])
  })
})

describe('bucketCashFlow', () => {
  it('splits each bucket into what came in and what went out, and nets the two', () => {
    const buckets = bucketsOf(range('2026-03-01', '2026-03-03'), 'day')

    const flow = bucketCashFlow(
      [
        record('100.0000', '2026-03-01T08:00'),
        record('-40.0000', '2026-03-01T09:00'),
        record('-10.0000', '2026-03-02T09:00'),
      ],
      buckets,
    )

    expect(flow.income).toEqual(['100.0000', '0.0000'])
    expect(flow.expense).toEqual(['-40.0000', '-10.0000'])
    expect(flow.net).toEqual(['60.0000', '-10.0000'])
  })
})

describe('balanceSeries', () => {
  const buckets = bucketsOf(range('2026-03-01', '2026-03-04'), 'day')

  it('reads the balance at the end of each bucket, carrying what came before the first one', () => {
    const series = balanceSeries(
      '1000.0000' as Money,
      [
        record('-100.0000', '2026-03-01T08:00'),
        record('-10.0000', '2026-03-03T08:00'),
      ],
      buckets,
    )

    expect(series).toEqual(['900.0000', '900.0000', '890.0000'])
  })

  it('reads the opening balance for every bucket when nothing happened', () => {
    expect(balanceSeries('250.0000' as Money, [], buckets)).toEqual([
      '250.0000',
      '250.0000',
      '250.0000',
    ])
  })

  it('counts a record no bucket covers in none of them, since the opening balance already holds it', () => {
    const series = balanceSeries(
      '100.0000' as Money,
      [record('-50.0000', '2026-02-01')],
      buckets,
    )

    expect(series).toEqual(['100.0000', '100.0000', '100.0000'])
  })
})

describe('totalsByCategory', () => {
  it('sums the records of each category under the category they name, and nothing higher', () => {
    const totals = totalsByCategory([
      record('-10.0000', '2026-03-01'),
      record('-5.0000', '2026-03-02', { categoryId: GROCERIES }),
      record('-2.0000', '2026-03-03', { categoryId: GROCERIES }),
    ])

    expect(totals.get(FOOD)).toBe('-10.0000')
    expect(totals.get(GROCERIES)).toBe('-7.0000')
  })
})

describe('totalsByBranch', () => {
  const totals = new Map<string, Money>([
    [FOOD, '-10.0000' as Money],
    [GROCERIES, '-5.0000' as Money],
    [RESTAURANTS, '-2.0000' as Money],
    [SALARY, '100.0000' as Money],
  ])

  it('sums a whole line into the root it hangs under', () => {
    const roots = totalsByBranch(totals, CATEGORIES, null)

    expect(roots.get(FOOD)).toBe('-17.0000')
    expect(roots.get(SALARY)).toBe('100.0000')
  })

  it('sums into the children of the category asked for, which is what opening one shows', () => {
    const under = totalsByBranch(totals, CATEGORIES, FOOD)

    expect([...under]).toEqual([[GROCERIES, '-7.0000']])
  })

  it('leaves out a category whose own total is all there is, since it has nothing to open', () => {
    expect([...totalsByBranch(totals, CATEGORIES, RESTAURANTS)]).toEqual([])
  })

  it('reads a category the wallet no longer holds as a branch of its own, so its records are still counted', () => {
    const gone = new Map<string, Money>([['gone', '-4.0000' as Money]])

    expect([...totalsByBranch(gone, CATEGORIES, null)]).toEqual([
      ['gone', '-4.0000'],
    ])
  })
})

describe('totalsByLabel', () => {
  it('counts a record under each label it carries, and the rest as unlabelled', () => {
    const records = [
      record('-10.0000', '2026-03-01'),
      record('-4.0000', '2026-03-02'),
    ]
    const labels = new Map([[records[0]!.id, new Set([LABEL, OTHER_LABEL])]])

    const totals = totalsByLabel(records, labels)

    // the record carries both labels, so the totals add up to more than the records did: the chart says so
    expect(totals.byLabel.get(LABEL)).toBe('-10.0000')
    expect(totals.byLabel.get(OTHER_LABEL)).toBe('-10.0000')
    expect(totals.unlabelled).toBe('-4.0000')
  })
})

describe('topTotals', () => {
  it('names the biggest totals first, however many were asked for', () => {
    const totals = new Map<string, Money>([
      ['a', '-10.0000' as Money],
      ['b', '-30.0000' as Money],
      ['c', '-20.0000' as Money],
    ])

    expect(topTotals(totals, 2)).toEqual([
      ['b', '-30.0000'],
      ['c', '-20.0000'],
    ])
  })

  it('reads the biggest by how much money moved rather than by its sign', () => {
    const totals = new Map<string, Money>([
      ['small', '5.0000' as Money],
      ['big', '-50.0000' as Money],
    ])

    expect(topTotals(totals, 1)).toEqual([['big', '-50.0000']])
  })
})

describe('topExpenses', () => {
  it('names the biggest outflows first and leaves what came in out', () => {
    const records = [
      record('-10.0000', '2026-03-01'),
      record('500.0000', '2026-03-02'),
      record('-200.0000', '2026-03-03'),
    ]

    expect(topExpenses(records, 5).map((row) => row.value)).toEqual([
      '-200.0000',
      '-10.0000',
    ])
  })

  it('names no more than the count asked for', () => {
    const records = [
      record('-10.0000', '2026-03-01'),
      record('-20.0000', '2026-03-02'),
    ]

    expect(topExpenses(records, 1)).toHaveLength(1)
  })
})

describe('cashFlowReport', () => {
  it('counts the records of each side, their total, and their averages per day and per record', () => {
    // ten days, so a 100 outflow is 10 a day
    const report = cashFlowReport(
      [
        record('60.0000', '2026-03-02'),
        record('-60.0000', '2026-03-03'),
        record('-40.0000', '2026-03-04'),
      ],
      range('2026-03-01', '2026-03-11'),
    )

    expect(report.income).toEqual({
      count: 1,
      total: '60.0000',
      dailyAverage: '6.0000',
      recordAverage: '60.0000',
    })
    expect(report.expense).toEqual({
      count: 2,
      total: '-100.0000',
      dailyAverage: '-10.0000',
      recordAverage: '-50.0000',
    })
    expect(report.net).toBe('-40.0000')
  })

  it('averages a side with no records as nothing rather than as no answer', () => {
    const report = cashFlowReport([], range('2026-03-01', '2026-03-11'))

    expect(report.income.recordAverage).toBe('0.0000')
    expect(report.income.dailyAverage).toBe('0.0000')
  })

  it('keeps the daily average daily however long the period is', () => {
    const report = cashFlowReport(
      [record('-3650.0000', '2026-03-02')],
      range('2026-01-01', '2027-01-01'),
    )

    expect(report.expense.dailyAverage).toBe('-10.0000')
  })
})

describe('recordsBook', () => {
  const current = new Map<string, Money>([
    [GROCERIES, '-80.0000' as Money],
    [RESTAURANTS, '-20.0000' as Money],
    [SALARY, '500.0000' as Money],
  ])
  const previous = new Map<string, Money>([
    [GROCERIES, '-50.0000' as Money],
    [SALARY, '400.0000' as Money],
  ])

  it('files a line under the side of zero its own total is on', () => {
    const book = recordsBook(current, previous, CATEGORIES)

    expect(book.expense.map((row) => row.category.id)).toEqual([FOOD])
    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })

  it('sums a line including everything under it, in both periods', () => {
    const book = recordsBook(current, previous, CATEGORIES)
    const food = book.expense[0]!

    expect(food.total).toBe('-100.0000')
    expect(food.previous).toBe('-50.0000')
    expect(food.change).toBe(1)
  })

  it('keeps the categories under a line, so the user can open it', () => {
    const book = recordsBook(current, previous, CATEGORIES)
    const groceries = book.expense[0]!.children[0]!

    expect(groceries.category.id).toBe(GROCERIES)
    expect(groceries.total).toBe('-100.0000')
    expect(groceries.children.map((row) => row.category.id)).toEqual([
      RESTAURANTS,
    ])
  })

  it('leaves out a category with nothing in either period', () => {
    const book = recordsBook(
      new Map([[SALARY, '500.0000' as Money]]),
      new Map(),
      CATEGORIES,
    )

    expect(book.expense).toEqual([])
    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })

  it('keeps a category that held something last period and nothing this one, so a line that stopped is on screen', () => {
    const book = recordsBook(
      new Map(),
      new Map([[GROCERIES, '-50.0000' as Money]]),
      CATEGORIES,
    )

    expect(book.expense.map((row) => row.category.id)).toEqual([FOOD])
    expect(book.expense[0]!.total).toBe('0.0000')
  })

  it('subtotals each side and the two together, each against the period before', () => {
    const book = recordsBook(current, previous, CATEGORIES)

    expect(book.expenseTotal).toEqual({
      total: '-100.0000',
      previous: '-50.0000',
      change: 1,
    })
    expect(book.incomeTotal.total).toBe('500.0000')
    expect(book.grandTotal).toEqual({
      total: '400.0000',
      previous: '350.0000',
      change: 400 / 350 - 1,
    })
  })

  it('files a line whose total is nothing this period under the side it was on before', () => {
    const book = recordsBook(
      new Map([[SALARY, '0.0000' as Money]]),
      new Map([[SALARY, '400.0000' as Money]]),
      CATEGORIES,
    )

    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })
})
