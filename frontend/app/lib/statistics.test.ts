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

// buckets below are written as the day they start on, so we fix the time zone for them to be stable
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
      record('100.000000000000000000', '2026-03-02'),
      record('-30.000000000000000000', '2026-03-03'),
      record('-20.000000000000000000', '2026-03-04'),
    ])

    expect(flow.income).toBe('100.000000000000000000')
    expect(flow.expense).toBe('-50.000000000000000000')
    expect(flow.net).toBe('50.000000000000000000')
  })

  it('counts a record worth nothing on neither side', () => {
    const flow = cashFlow([record('0.000000000000000000', '2026-03-02')])

    expect(flow.income).toBe('0.000000000000000000')
    expect(flow.expense).toBe('0.000000000000000000')
  })

  it('gives zero on both sides when there are no records', () => {
    expect(cashFlow([])).toEqual({
      income: '0.000000000000000000',
      expense: '0.000000000000000000',
      net: '0.000000000000000000',
    })
  })
})

describe('changeRatio', () => {
  it('gives a rise as a fraction of the previous period', () => {
    expect(
      changeRatio(
        '150.000000000000000000' as Money,
        '100.000000000000000000' as Money,
      ),
    ).toBe(0.5)
  })

  it('gives a fall as a negative fraction', () => {
    expect(
      changeRatio(
        '50.000000000000000000' as Money,
        '100.000000000000000000' as Money,
      ),
    ).toBe(-0.5)
  })

  it('gives a fall below a negative previous period as a negative fraction of its size', () => {
    expect(
      changeRatio(
        '-150.000000000000000000' as Money,
        '-100.000000000000000000' as Money,
      ),
    ).toBe(-0.5)
  })

  it('gives a rise towards zero from a negative previous period as a positive fraction', () => {
    expect(
      changeRatio(
        '-50.000000000000000000' as Money,
        '-100.000000000000000000' as Money,
      ),
    ).toBe(0.5)
  })

  it('has no answer when the previous period is zero', () => {
    expect(
      changeRatio(
        '50.000000000000000000' as Money,
        '0.000000000000000000' as Money,
      ),
    ).toBe(null)
  })

  it('gives a rise across zero as a positive fraction', () => {
    expect(
      changeRatio(
        '50.000000000000000000' as Money,
        '-100.000000000000000000' as Money,
      ),
    ).toBe(1.5)
  })
})

describe('bucketOf', () => {
  const buckets = bucketsOf(range('2026-03-01', '2026-03-05'), 'day')

  it('finds the bucket a date falls in', () => {
    expect(
      bucketOf(DateTime.fromISO('2026-03-03T18:00').toJSDate(), buckets),
    ).toBe(2)
  })

  it('finds the bucket starting on the date', () => {
    expect(bucketOf(buckets[1]!, buckets)).toBe(1)
  })

  it('finds no bucket for a date before the first one', () => {
    expect(bucketOf(DateTime.fromISO('2026-02-28').toJSDate(), buckets)).toBe(
      -1,
    )
  })

  it('finds the last bucket for a date past every one of them', () => {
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
        record('10.000000000000000000', '2026-03-01T08:00'),
        record('5.000000000000000000', '2026-03-01T20:00'),
        record('-3.000000000000000000', '2026-03-03T12:00'),
      ],
      buckets,
    )

    expect(sums).toEqual([
      '15.000000000000000000',
      '0.000000000000000000',
      '-3.000000000000000000',
    ])
  })

  it('leaves out a record no bucket covers', () => {
    expect(
      bucketSums([record('10.000000000000000000', '2026-02-20')], buckets),
    ).toEqual([
      '0.000000000000000000',
      '0.000000000000000000',
      '0.000000000000000000',
    ])
  })
})

describe('bucketCashFlow', () => {
  it('splits each bucket into what came in and what went out, and nets the two', () => {
    const buckets = bucketsOf(range('2026-03-01', '2026-03-03'), 'day')

    const flow = bucketCashFlow(
      [
        record('100.000000000000000000', '2026-03-01T08:00'),
        record('-40.000000000000000000', '2026-03-01T09:00'),
        record('-10.000000000000000000', '2026-03-02T09:00'),
      ],
      buckets,
    )

    expect(flow.income).toEqual([
      '100.000000000000000000',
      '0.000000000000000000',
    ])
    expect(flow.expense).toEqual([
      '-40.000000000000000000',
      '-10.000000000000000000',
    ])
    expect(flow.net).toEqual([
      '60.000000000000000000',
      '-10.000000000000000000',
    ])
  })
})

describe('balanceSeries', () => {
  const buckets = bucketsOf(range('2026-03-01', '2026-03-04'), 'day')

  it('gives the balance at the end of each bucket, starting from the opening balance', () => {
    const series = balanceSeries(
      '1000.000000000000000000' as Money,
      [
        record('-100.000000000000000000', '2026-03-01T08:00'),
        record('-10.000000000000000000', '2026-03-03T08:00'),
      ],
      buckets,
    )

    expect(series).toEqual([
      '900.000000000000000000',
      '900.000000000000000000',
      '890.000000000000000000',
    ])
  })

  it('repeats the opening balance when there are no records', () => {
    expect(
      balanceSeries('250.000000000000000000' as Money, [], buckets),
    ).toEqual([
      '250.000000000000000000',
      '250.000000000000000000',
      '250.000000000000000000',
    ])
  })

  it('ignores a record no bucket covers', () => {
    const series = balanceSeries(
      '100.000000000000000000' as Money,
      [record('-50.000000000000000000', '2026-02-01')],
      buckets,
    )

    expect(series).toEqual([
      '100.000000000000000000',
      '100.000000000000000000',
      '100.000000000000000000',
    ])
  })
})

describe('totalsByCategory', () => {
  it('sums the records of each category under that category only', () => {
    const totals = totalsByCategory([
      record('-10.000000000000000000', '2026-03-01'),
      record('-5.000000000000000000', '2026-03-02', { categoryId: GROCERIES }),
      record('-2.000000000000000000', '2026-03-03', { categoryId: GROCERIES }),
    ])

    expect(totals.get(FOOD)).toBe('-10.000000000000000000')
    expect(totals.get(GROCERIES)).toBe('-7.000000000000000000')
  })
})

describe('totalsByBranch', () => {
  const totals = new Map<string, Money>([
    [FOOD, '-10.000000000000000000' as Money],
    [GROCERIES, '-5.000000000000000000' as Money],
    [RESTAURANTS, '-2.000000000000000000' as Money],
    [SALARY, '100.000000000000000000' as Money],
  ])

  it('sums a whole line into the root it hangs under', () => {
    const roots = totalsByBranch(totals, CATEGORIES, null)

    expect(roots.get(FOOD)).toBe('-17.000000000000000000')
    expect(roots.get(SALARY)).toBe('100.000000000000000000')
  })

  it('sums into the children of the given category', () => {
    const under = totalsByBranch(totals, CATEGORIES, FOOD)

    expect([...under]).toEqual([[GROCERIES, '-7.000000000000000000']])
  })

  it('is empty for a category without children', () => {
    expect([...totalsByBranch(totals, CATEGORIES, RESTAURANTS)]).toEqual([])
  })

  it('counts a category the wallet no longer holds as its own branch', () => {
    const gone = new Map<string, Money>([
      ['gone', '-4.000000000000000000' as Money],
    ])

    expect([...totalsByBranch(gone, CATEGORIES, null)]).toEqual([
      ['gone', '-4.000000000000000000'],
    ])
  })
})

describe('totalsByLabel', () => {
  it('counts a record under each label it carries, and the rest as unlabelled', () => {
    const records = [
      record('-10.000000000000000000', '2026-03-01'),
      record('-4.000000000000000000', '2026-03-02'),
    ]
    const labels = new Map([[records[0]!.id, new Set([LABEL, OTHER_LABEL])]])

    const totals = totalsByLabel(records, labels)

    // the record has both labels, so the label totals add up to more than the record
    expect(totals.byLabel.get(LABEL)).toBe('-10.000000000000000000')
    expect(totals.byLabel.get(OTHER_LABEL)).toBe('-10.000000000000000000')
    expect(totals.unlabelled).toBe('-4.000000000000000000')
  })
})

describe('topTotals', () => {
  it('lists the biggest totals first, up to the count asked for', () => {
    const totals = new Map<string, Money>([
      ['a', '-10.000000000000000000' as Money],
      ['b', '-30.000000000000000000' as Money],
      ['c', '-20.000000000000000000' as Money],
    ])

    expect(topTotals(totals, 2)).toEqual([
      ['b', '-30.000000000000000000'],
      ['c', '-20.000000000000000000'],
    ])
  })

  it('ranks totals by size, ignoring their sign', () => {
    const totals = new Map<string, Money>([
      ['small', '5.000000000000000000' as Money],
      ['big', '-50.000000000000000000' as Money],
    ])

    expect(topTotals(totals, 1)).toEqual([['big', '-50.000000000000000000']])
  })
})

describe('topExpenses', () => {
  it('lists the biggest expenses first and leaves out income', () => {
    const records = [
      record('-10.000000000000000000', '2026-03-01'),
      record('500.000000000000000000', '2026-03-02'),
      record('-200.000000000000000000', '2026-03-03'),
    ]

    expect(topExpenses(records, 5).map((row) => row.value)).toEqual([
      '-200.000000000000000000',
      '-10.000000000000000000',
    ])
  })

  it('lists no more than the count asked for', () => {
    const records = [
      record('-10.000000000000000000', '2026-03-01'),
      record('-20.000000000000000000', '2026-03-02'),
    ]

    expect(topExpenses(records, 1)).toHaveLength(1)
  })
})

describe('cashFlowReport', () => {
  it('counts the records of each side, their total, and their averages per day and per record', () => {
    // ten days, so a 100 outflow is 10 a day
    const report = cashFlowReport(
      [
        record('60.000000000000000000', '2026-03-02'),
        record('-60.000000000000000000', '2026-03-03'),
        record('-40.000000000000000000', '2026-03-04'),
      ],
      range('2026-03-01', '2026-03-11'),
    )

    expect(report.income).toEqual({
      count: 1,
      total: '60.000000000000000000',
      dailyAverage: '6.000000000000000000',
      recordAverage: '60.000000000000000000',
    })
    expect(report.expense).toEqual({
      count: 2,
      total: '-100.000000000000000000',
      dailyAverage: '-10.000000000000000000',
      recordAverage: '-50.000000000000000000',
    })
    expect(report.net).toBe('-40.000000000000000000')
  })

  it('gives zero averages for a side with no records', () => {
    const report = cashFlowReport([], range('2026-03-01', '2026-03-11'))

    expect(report.income.recordAverage).toBe('0.000000000000000000')
    expect(report.income.dailyAverage).toBe('0.000000000000000000')
  })

  it('keeps the daily average daily however long the period is', () => {
    const report = cashFlowReport(
      [record('-3650.000000000000000000', '2026-03-02')],
      range('2026-01-01', '2027-01-01'),
    )

    expect(report.expense.dailyAverage).toBe('-10.000000000000000000')
  })
})

describe('recordsBook', () => {
  const current = new Map<string, Money>([
    [GROCERIES, '-80.000000000000000000' as Money],
    [RESTAURANTS, '-20.000000000000000000' as Money],
    [SALARY, '500.000000000000000000' as Money],
  ])
  const previous = new Map<string, Money>([
    [GROCERIES, '-50.000000000000000000' as Money],
    [SALARY, '400.000000000000000000' as Money],
  ])

  it('files a line under income or expenses by the sign of its total', () => {
    const book = recordsBook(current, previous, CATEGORIES)

    expect(book.expense.map((row) => row.category.id)).toEqual([FOOD])
    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })

  it('sums a line including everything under it, in both periods', () => {
    const book = recordsBook(current, previous, CATEGORIES)
    const food = book.expense[0]!

    expect(food.total).toBe('-100.000000000000000000')
    expect(food.previous).toBe('-50.000000000000000000')
  })

  it('keeps the categories under a line, so the user can open it', () => {
    const book = recordsBook(current, previous, CATEGORIES)
    const groceries = book.expense[0]!.children[0]!

    expect(groceries.category.id).toBe(GROCERIES)
    expect(groceries.total).toBe('-100.000000000000000000')
    expect(groceries.children.map((row) => row.category.id)).toEqual([
      RESTAURANTS,
    ])
  })

  it('leaves out a category with nothing in either period', () => {
    const book = recordsBook(
      new Map([[SALARY, '500.000000000000000000' as Money]]),
      new Map(),
      CATEGORIES,
    )

    expect(book.expense).toEqual([])
    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })

  it('keeps a category that only had records in the previous period', () => {
    const book = recordsBook(
      new Map(),
      new Map([[GROCERIES, '-50.000000000000000000' as Money]]),
      CATEGORIES,
    )

    expect(book.expense.map((row) => row.category.id)).toEqual([FOOD])
    expect(book.expense[0]!.total).toBe('0.000000000000000000')
  })

  it('subtotals each side and the two together, each against the period before', () => {
    const book = recordsBook(current, previous, CATEGORIES)

    expect(book.expenseTotal).toEqual({
      total: '-100.000000000000000000',
      previous: '-50.000000000000000000',
    })
    expect(book.incomeTotal.total).toBe('500.000000000000000000')
    expect(book.grandTotal).toEqual({
      total: '400.000000000000000000',
      previous: '350.000000000000000000',
    })
  })

  it('files a line with a zero total under its side in the previous period', () => {
    const book = recordsBook(
      new Map([[SALARY, '0.000000000000000000' as Money]]),
      new Map([[SALARY, '400.000000000000000000' as Money]]),
      CATEGORIES,
    )

    expect(book.income.map((row) => row.category.id)).toEqual([SALARY])
  })
})
