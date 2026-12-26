import { and, asc, not } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { computed, nextTick, ref, type Ref } from 'vue'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  chooseDates,
  chooseSpan,
  clearedRecordFilter,
  defaultRecordFilter,
  filterRange,
  listFilterQuery,
  matchesBudgetFilter,
  matchesRecordFilter,
  OUTSIDE,
  parseListFilter,
  parseRecordFilter,
  recordFilterActive,
  recordFilterConditions,
  recordFilterContext,
  recordFilterQuery,
  recordQueryInputs,
  type RecordFilter,
} from './recordFilter'
import { DateTime, Settings } from 'luxon'
import { ALL_TIME, CUSTOM, DEFAULT_SPAN, spanIndexFromKey } from './spans'
import type { Money } from './money'

const ACCOUNT = '00000000-0000-4000-8000-00000000000a'
const OTHER_ACCOUNT = '00000000-0000-4000-8000-00000000000b'
const CATEGORY = '00000000-0000-4000-8000-0000000000a1'
const OTHER_CATEGORY = '00000000-0000-4000-8000-0000000000a2'
const TRANSFERS = '00000000-0000-4000-8000-0000000000a3'
const LABEL = '00000000-0000-4000-8000-0000000000b1'
const OTHER_LABEL = '00000000-0000-4000-8000-0000000000b2'

const MONTH = spanIndexFromKey('month')!
const WEEK = spanIndexFromKey('week')!
const MONTH_FROM = spanIndexFromKey('month-from')!
const WEEK_FROM = spanIndexFromKey('week-from')!
const QUARTER_FROM = spanIndexFromKey('quarter-from')!

function category(id: string, key: string | null = null): schema.Category {
  return {
    id,
    walletId: '00000000-0000-4000-8000-000000000001',
    categoryId: null,
    name: id,
    color: '#000000',
    icon: 'x',
    key,
    opTime: new Date(0),
    deleted: false,
  }
}

function record(overrides: Partial<schema.Record> = {}): schema.Record {
  return {
    id: crypto.randomUUID(),
    accountId: ACCOUNT,
    categoryId: CATEGORY,
    debtId: null,
    transferId: null,
    shareOf: null,
    plannedId: null,
    peerId: null,
    peerWalletId: null,
    value: '-4.500000000000000000' as Money,
    payee: 'Cafe',
    description: null,
    datetime: new Date('2026-03-01T12:00:00.000Z'),
    created: new Date('2026-03-01T12:00:00.000Z'),
    opTime: new Date('2026-03-01T12:00:00.000Z'),
    deleted: false,
    ...overrides,
  }
}

function filter(overrides: Partial<RecordFilter> = {}): RecordFilter {
  return { ...defaultRecordFilter(), ...overrides }
}

describe('parseRecordFilter', () => {
  it('reads an empty query as the default filter', () => {
    expect(parseRecordFilter({})).toEqual(defaultRecordFilter())
  })

  it('reads the accounts and the categories as comma-separated ids', () => {
    const parsed = parseRecordFilter({
      accounts: `${ACCOUNT},${OTHER_ACCOUNT}`,
      categories: CATEGORY,
    })

    expect(parsed.accountIds).toEqual([ACCOUNT, OTHER_ACCOUNT])
    expect(parsed.categoryIds).toEqual([CATEGORY])
  })

  it('reads the labels as comma-separated ids', () => {
    const parsed = parseRecordFilter({ labels: `${LABEL},${OTHER_LABEL}` })

    expect(parsed.labelIds).toEqual([LABEL, OTHER_LABEL])
  })

  it('keeps a repeated id once', () => {
    const parsed = parseRecordFilter({
      accounts: `${ACCOUNT},${ACCOUNT},,${OTHER_ACCOUNT}`,
    })

    expect(parsed.accountIds).toEqual([ACCOUNT, OTHER_ACCOUNT])
  })

  it('keeps an id the wallet no longer holds, so the link matches nothing instead of everything', () => {
    expect(parseRecordFilter({ accounts: 'not-an-id' }).accountIds).toEqual([
      'not-an-id',
    ])
  })

  it('reads the span by its key, so reordering the spans keeps links valid', () => {
    expect(parseRecordFilter({ span: 'month' }).spanIndex).toBe(MONTH)
  })

  it('falls back to the default span for an unknown key', () => {
    expect(parseRecordFilter({ span: 'fortnight' }).spanIndex).toBe(
      DEFAULT_SPAN,
    )
  })

  it('reads the all-time span only on a page that allows it', () => {
    expect(parseRecordFilter({ span: 'all' }, true).spanIndex).toBe(ALL_TIME)
    expect(parseRecordFilter({ span: 'all' }).spanIndex).toBe(DEFAULT_SPAN)
  })

  it('reads where a cycle starts and how many cycles back the page is', () => {
    expect(
      parseRecordFilter({ span: 'month-from', start: '25', page: '2' }),
    ).toMatchObject({ spanIndex: MONTH_FROM, start: 25, page: 2 })
  })

  it('ignores the start of a span that is not a cycle', () => {
    expect(parseRecordFilter({ span: 'month', start: '25' }).start).toBe(0)
  })

  it('reads how many periods back the page is', () => {
    expect(parseRecordFilter({ span: 'month', page: '3' }).page).toBe(3)
  })

  it('starts on the current period when the page is not a whole number', () => {
    // the page is used to compute a date. Luxon throws on a page that is not a number, and would crash the page
    for (const page of [
      'abc',
      '-1',
      '1.5',
      '1e3',
      '',
      '99999999999999999999',
    ]) {
      expect(parseRecordFilter({ span: 'month', page }).page).toBe(0)
    }
  })

  it('reads the first and the last day of a custom range', () => {
    const parsed = parseRecordFilter({
      span: 'custom',
      from: '2026-09-01',
      to: '2026-11-30',
      page: '2',
    })

    expect(parsed).toMatchObject({
      spanIndex: CUSTOM,
      from: '2026-09-01',
      to: '2026-11-30',
      page: 0,
    })
  })

  it('puts the days of a custom range back in order', () => {
    const parsed = parseRecordFilter({
      span: 'custom',
      from: '2026-11-30',
      to: '2026-09-01',
    })

    expect(parsed).toMatchObject({ from: '2026-09-01', to: '2026-11-30' })
  })

  it('falls back to the default span when a day of a custom range is missing or not a real day', () => {
    for (const [from, to] of [
      ['2026-09-01', ''],
      ['2026-02-31', '2026-03-31'],
      ['2026-09-01', '+275760-09-13'],
      ['2026-9-1', '2026-11-30'],
      ['1899-12-31', '2026-11-30'],
      ['2026-09-01', '2200-01-01'],
    ] as [string, string][]) {
      expect(parseRecordFilter({ span: 'custom', from, to })).toMatchObject({
        spanIndex: DEFAULT_SPAN,
        from: '',
        to: '',
      })
    }
  })

  it('ignores the days of a span that is not custom', () => {
    expect(
      parseRecordFilter({
        span: 'month',
        from: '2026-09-01',
        to: '2026-11-30',
      }),
    ).toMatchObject({ from: '', to: '' })
  })

  it('reads the kind of records to show', () => {
    expect(parseRecordFilter({ kind: 'income' }).kind).toBe('income')
    expect(parseRecordFilter({ kind: 'expense' }).kind).toBe('expense')
    expect(parseRecordFilter({ kind: 'transfer' }).kind).toBe('transfer')
  })

  it('reads an unknown kind as every kind', () => {
    expect(parseRecordFilter({ kind: 'both' }).kind).toBe('all')
  })

  it('reads the text to search for', () => {
    expect(parseRecordFilter({ q: '  coffee ' }).text).toBe('coffee')
  })

  it('reads the first value of a key the query repeats', () => {
    // vue-router gives ?q=a&q=b as an array
    expect(parseRecordFilter({ q: ['coffee', 'tea'] }).text).toBe('coffee')
  })
})

describe('recordFilterQuery', () => {
  it('writes nothing for the default filter', () => {
    expect(recordFilterQuery(defaultRecordFilter())).toEqual({})
  })

  it('round-trips every field it wrote', () => {
    const original = filter({
      accountIds: [ACCOUNT, OTHER_ACCOUNT],
      categoryIds: [CATEGORY],
      labelIds: [LABEL],
      kind: 'expense',
      text: 'coffee',
      spanIndex: MONTH,
      page: 2,
    })

    expect(parseRecordFilter(recordFilterQuery(original))).toEqual(original)
  })

  it('round-trips a custom range', () => {
    const original = filter({
      spanIndex: CUSTOM,
      from: '2026-09-01',
      to: '2026-11-30',
    })

    expect(recordFilterQuery(original)).toEqual({
      span: 'custom',
      from: '2026-09-01',
      to: '2026-11-30',
    })
    expect(parseRecordFilter(recordFilterQuery(original))).toEqual(original)
  })

  it('leaves out every field on its default value', () => {
    expect(recordFilterQuery(filter({ text: 'coffee' }))).toEqual({
      q: 'coffee',
    })
  })

  it('writes the keys in a fixed order', () => {
    const query = recordFilterQuery(
      filter({
        accountIds: [ACCOUNT],
        categoryIds: [CATEGORY],
        labelIds: [LABEL],
        kind: 'income',
        text: 'coffee',
        spanIndex: MONTH,
        page: 1,
      }),
    )

    expect(Object.keys(query)).toEqual([
      'accounts',
      'categories',
      'labels',
      'kind',
      'q',
      'span',
      'page',
    ])
  })

  it('round-trips a cycle, with where it starts and how many cycles back', () => {
    const original = filter({ spanIndex: MONTH_FROM, start: 25, page: 2 })

    expect(recordFilterQuery(original)).toEqual({
      span: 'month-from',
      page: '2',
      start: '25',
    })
    expect(parseRecordFilter(recordFilterQuery(original))).toEqual(original)
  })

  it('leaves out the page of a span without pages', () => {
    const query = recordFilterQuery(filter({ spanIndex: ALL_TIME, page: 2 }))

    expect(query.page).toBe(undefined)
  })
})

describe('recordFilterActive', () => {
  it('is false for the default filter', () => {
    expect(recordFilterActive(defaultRecordFilter())).toBe(false)
  })

  it('is true for each field the clear button clears', () => {
    expect(recordFilterActive(filter({ accountIds: [ACCOUNT] }))).toBe(true)
    expect(recordFilterActive(filter({ categoryIds: [CATEGORY] }))).toBe(true)
    expect(recordFilterActive(filter({ labelIds: [LABEL] }))).toBe(true)
    expect(recordFilterActive(filter({ kind: 'income' }))).toBe(true)
    expect(recordFilterActive(filter({ text: 'coffee' }))).toBe(true)
  })

  it('is true for an id the wallet no longer holds, so the user can clear it', () => {
    // the account select shows an unknown id as nothing selected
    expect(recordFilterActive(filter({ accountIds: ['gone'] }))).toBe(true)
  })

  it('ignores the span', () => {
    expect(recordFilterActive(filter({ spanIndex: MONTH, page: 3 }))).toBe(
      false,
    )
  })
})

describe('clearedRecordFilter', () => {
  it('clears every field except the span', () => {
    expect(clearedRecordFilter()).toEqual({
      accountIds: [],
      categoryIds: [],
      labelIds: [],
      kind: 'all',
      text: '',
    })
  })

  it('leaves the span, the page and the days out, so clearing keeps the span the user chose', () => {
    const cleared = clearedRecordFilter()

    expect('spanIndex' in cleared).toBe(false)
    expect('page' in cleared).toBe(false)
    expect('from' in cleared).toBe(false)
    expect('to' in cleared).toBe(false)
    expect('start' in cleared).toBe(false)
  })
})

describe('chooseSpan', () => {
  // the custom range starts on the days shown, which depend on today and the time zone
  beforeAll(() => {
    Settings.defaultZone = 'Europe/Zurich'
    const now = DateTime.fromISO('2026-12-03T15:00').toMillis()
    Settings.now = () => now
  })

  afterAll(() => {
    Settings.defaultZone = 'system'
    Settings.now = () => Date.now()
  })

  it('starts a custom range on the days of the period shown, so the list does not move', () => {
    const shown = filter({ spanIndex: MONTH, page: 2 })

    expect(chooseSpan(shown, CUSTOM)).toEqual({
      spanIndex: CUSTOM,
      page: 0,
      start: 0,
      from: '2026-10-01',
      to: '2026-10-31',
    })
  })

  it('starts a custom range from all time on the default span, rather than across centuries', () => {
    const shown = filter({ spanIndex: ALL_TIME })

    expect(chooseSpan(shown, CUSTOM)).toMatchObject({
      from: '2026-01-01',
      to: '2026-12-03',
    })
  })

  it('forgets the days of a custom range when another span is chosen', () => {
    const shown = filter({
      spanIndex: CUSTOM,
      from: '2026-09-01',
      to: '2026-11-30',
    })

    expect(chooseSpan(shown, MONTH)).toEqual({
      spanIndex: MONTH,
      page: 0,
      from: '',
      to: '',
      start: 0,
    })
  })

  it('starts a cycle so that the current one ends today', () => {
    const shown = filter({ spanIndex: MONTH })

    // 3 December 2026 is a Thursday
    const week = filterRange({ ...shown, ...chooseSpan(shown, WEEK_FROM) })
    expect(week.from).toEqual(DateTime.fromISO('2026-11-27').toJSDate())
    const month = filterRange({ ...shown, ...chooseSpan(shown, MONTH_FROM) })
    expect(month.from).toEqual(DateTime.fromISO('2026-11-04').toJSDate())
    const quarter = filterRange({
      ...shown,
      ...chooseSpan(shown, QUARTER_FROM),
    })
    expect(quarter.from).toEqual(DateTime.fromISO('2026-10-01').toJSDate())
  })

  it('starts a custom range on the days of the cycle shown', () => {
    const shown = filter({ spanIndex: MONTH_FROM, start: 25, page: 1 })

    expect(chooseSpan(shown, CUSTOM)).toMatchObject({
      from: '2026-10-25',
      to: '2026-11-24',
    })
  })

  it('starts a cycle whose start is missing or out of range so that the current one ends today', () => {
    expect(parseRecordFilter({ span: 'month-from' }).start).toBe(4)
    for (const start of ['', '0', '32', '1.5', 'abc', '0x5', ' 5']) {
      expect(parseRecordFilter({ span: 'month-from', start }).start).toBe(4)
    }
    expect(parseRecordFilter({ span: 'week-from', start: '8' }).start).toBe(5)
    expect(parseRecordFilter({ span: 'quarter-from', start: '13' }).start).toBe(
      1,
    )
  })

  it('goes back to the current period when another span is chosen', () => {
    expect(
      chooseSpan(filter({ spanIndex: MONTH, page: 3 }), WEEK),
    ).toMatchObject({
      page: 0,
    })
  })
})

describe('chooseDates', () => {
  it('keeps days already in order', () => {
    expect(chooseDates('2026-09-01', '2026-11-30')).toEqual({
      from: '2026-09-01',
      to: '2026-11-30',
    })
  })

  it('swaps a start after the end', () => {
    expect(chooseDates('2026-11-30', '2026-09-01')).toEqual({
      from: '2026-09-01',
      to: '2026-11-30',
    })
  })
})

describe('the filter of a list without a span', () => {
  const kinds = ['all', 'income', 'expense'] as const

  it('keeps the tab and the sort of the page when filters are set and cleared', () => {
    const page = { tab: 'ended', sort: 'spent' }
    const set = listFilterQuery(
      page,
      filter({ kind: 'income', text: 'rent', categoryIds: [CATEGORY] }),
    )
    expect(set).toMatchObject({ ...page, kind: 'income', q: 'rent' })

    const cleared = listFilterQuery(set, {
      ...parseListFilter(set, kinds),
      ...clearedRecordFilter(),
    })
    expect(cleared).toEqual(page)
  })

  it('shows every kind when the URL names a kind the page has no tab for', () => {
    expect(parseListFilter({ kind: 'transfer' }, kinds).kind).toBe('all')
    expect(parseListFilter({ kind: 'expense' }, kinds).kind).toBe('expense')
  })

  it('ignores the accounts and the span in the URL, since the page has no control to clear them', () => {
    expect(
      parseListFilter({ accounts: ACCOUNT, span: 'month', page: '2' }, kinds),
    ).toEqual(defaultRecordFilter())
  })
})

describe('matchesBudgetFilter', () => {
  const groceries = {
    income: false,
    categoryId: CATEGORY,
    labelIds: [LABEL],
  }
  const uncategorised = { income: false, categoryId: null, labelIds: [LABEL] }
  const everyCategory = new Set<string>()

  it('takes income budgets or expense budgets by the kind of the filter', () => {
    const salary = { ...groceries, income: true }
    const income = filter({ kind: 'income' })
    const expense = filter({ kind: 'expense' })

    expect(matchesBudgetFilter(salary, income, everyCategory)).toBe(true)
    expect(matchesBudgetFilter(groceries, income, everyCategory)).toBe(false)
    expect(matchesBudgetFilter(salary, expense, everyCategory)).toBe(false)
    expect(matchesBudgetFilter(groceries, expense, everyCategory)).toBe(true)
  })

  it('takes the budgets of a chosen category and its children, but not of its parent or of no category', () => {
    const parent = category(OTHER_CATEGORY)
    const child = { ...category(CATEGORY), categoryId: OTHER_CATEGORY }
    const matches = (
      budget: typeof uncategorised | typeof groceries,
      chosen: string,
    ) =>
      matchesBudgetFilter(
        budget,
        filter({ categoryIds: [chosen] }),
        recordFilterContext([parent, child], [chosen]).categoryIds,
      )

    expect(matches(groceries, CATEGORY)).toBe(true)
    expect(matches(groceries, OTHER_CATEGORY)).toBe(true)
    expect(
      matches({ ...groceries, categoryId: OTHER_CATEGORY }, CATEGORY),
    ).toBe(false)
    expect(matches(uncategorised, CATEGORY)).toBe(false)
  })

  it('takes a budget carrying any one of the chosen labels', () => {
    const either = filter({ labelIds: [LABEL, OTHER_LABEL] })
    const other = filter({ labelIds: [OTHER_LABEL] })

    expect(matchesBudgetFilter(groceries, either, everyCategory)).toBe(true)
    expect(matchesBudgetFilter(groceries, other, everyCategory)).toBe(false)
  })
})

describe('matchesRecordFilter', () => {
  const every = {
    categoryIds: new Set<string>(),
    transferIds: new Set([TRANSFERS]),
  }
  const noLabels = new Set<string>()

  it('takes every record when nothing is narrowed', () => {
    expect(
      matchesRecordFilter(record(), defaultRecordFilter(), every, noLabels),
    ).toBe(true)
  })

  it('takes a record of an account the filter names', () => {
    const narrowed = filter({ accountIds: [ACCOUNT] })

    expect(matchesRecordFilter(record(), narrowed, every, noLabels)).toBe(true)
    expect(
      matchesRecordFilter(
        record({ accountId: OTHER_ACCOUNT }),
        narrowed,
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes a record of a category in the set', () => {
    const categories = {
      categoryIds: new Set([CATEGORY]),
      transferIds: new Set([TRANSFERS]),
    }

    expect(
      matchesRecordFilter(
        record(),
        filter({ categoryIds: [CATEGORY] }),
        categories,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ categoryId: OTHER_CATEGORY }),
        filter({ categoryIds: [CATEGORY] }),
        categories,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes only income when the filter asks for income', () => {
    const income = filter({ kind: 'income' })

    expect(
      matchesRecordFilter(
        record({ value: '12.000000000000000000' }),
        income,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ value: '-12.000000000000000000' }),
        income,
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes only expenses when the filter asks for expenses', () => {
    const expense = filter({ kind: 'expense' })

    expect(
      matchesRecordFilter(
        record({ value: '-12.000000000000000000' }),
        expense,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ value: '12.000000000000000000' }),
        expense,
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('leaves a zero record out of both income and expenses', () => {
    // an adjustment of zero is neither income nor expense
    expect(
      matchesRecordFilter(
        record({ value: '0.000000000000000000' }),
        filter({ kind: 'income' }),
        every,
        noLabels,
      ),
    ).toBe(false)
    expect(
      matchesRecordFilter(
        record({ value: '0.000000000000000000' }),
        filter({ kind: 'expense' }),
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('leaves transfers out of income and expenses', () => {
    const incoming = record({
      categoryId: TRANSFERS,
      transferId: crypto.randomUUID(),
      value: '12.000000000000000000' as Money,
    })
    const outgoing = record({
      categoryId: TRANSFERS,
      value: '-12.000000000000000000' as Money,
    })

    expect(
      matchesRecordFilter(
        incoming,
        filter({ kind: 'income' }),
        every,
        noLabels,
      ),
    ).toBe(false)
    expect(
      matchesRecordFilter(
        outgoing,
        filter({ kind: 'expense' }),
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes only transfers, between accounts or with the outside, when the filter asks for transfers', () => {
    const transfers = filter({ kind: 'transfer' })

    expect(
      matchesRecordFilter(
        record({ categoryId: TRANSFERS, transferId: crypto.randomUUID() }),
        transfers,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ categoryId: TRANSFERS }),
        transfers,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(matchesRecordFilter(record(), transfers, every, noLabels)).toBe(
      false,
    )
  })

  it('takes the transfers of every category with the transfers key', () => {
    const second = '00000000-0000-4000-8000-0000000000a4'
    const context = recordFilterContext(
      [category(TRANSFERS, 'transfers'), category(second, 'transfers')],
      [],
    )
    const transfers = filter({ kind: 'transfer' })

    for (const categoryId of [TRANSFERS, second]) {
      expect(
        matchesRecordFilter(
          record({ categoryId }),
          transfers,
          context,
          noLabels,
        ),
      ).toBe(true)
    }
  })

  it('takes a transfer with the outside when the filter names the Outside account', () => {
    const outside = filter({ accountIds: [OUTSIDE] })

    expect(
      matchesRecordFilter(
        record({ categoryId: TRANSFERS }),
        outside,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ categoryId: TRANSFERS, transferId: crypto.randomUUID() }),
        outside,
        every,
        noLabels,
      ),
    ).toBe(false)
    expect(matchesRecordFilter(record(), outside, every, noLabels)).toBe(false)
  })

  it('takes a record of a named account or a transfer with the outside when the filter names both', () => {
    const both = filter({ accountIds: [OTHER_ACCOUNT, OUTSIDE] })

    expect(
      matchesRecordFilter(
        record({ categoryId: TRANSFERS }),
        both,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ accountId: OTHER_ACCOUNT }),
        both,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(matchesRecordFilter(record(), both, every, noLabels)).toBe(false)
  })

  it('takes a record carrying any of the filtered labels', () => {
    const narrowed = filter({ labelIds: [LABEL, OTHER_LABEL] })

    expect(
      matchesRecordFilter(record(), narrowed, every, new Set([OTHER_LABEL])),
    ).toBe(true)
  })

  it('leaves out a record carrying none of the filtered labels', () => {
    const narrowed = filter({ labelIds: [LABEL] })

    expect(
      matchesRecordFilter(record(), narrowed, every, new Set([OTHER_LABEL])),
    ).toBe(false)
    expect(matchesRecordFilter(record(), narrowed, every, noLabels)).toBe(false)
  })

  it('takes a record whatever its labels when no label is filtered', () => {
    expect(
      matchesRecordFilter(
        record(),
        defaultRecordFilter(),
        every,
        new Set([LABEL]),
      ),
    ).toBe(true)
  })

  it('takes a zero record when every kind is shown', () => {
    expect(
      matchesRecordFilter(
        record({ value: '0.000000000000000000' }),
        defaultRecordFilter(),
        every,
        noLabels,
      ),
    ).toBe(true)
  })
})

describe('recordFilterConditions', () => {
  let database: TestDatabase
  let db: TestDatabase['db']

  beforeAll(async () => {
    database = await createTestDatabase()
    db = database.db
  })

  afterAll(async () => {
    await database.close()
  })

  afterEach(async () => {
    await database.truncate()
  })

  const RANGE = {
    from: new Date('2026-03-01T00:00:00.000Z'),
    to: new Date('2026-04-01T00:00:00.000Z'),
  }

  async function store(...records: Partial<schema.Record>[]) {
    await db.insert(schema.records).values(records.map((row) => record(row)))
  }

  /**
   * The payees the conditions take, in a stable order
   */
  async function payees(text: string): Promise<(string | null)[]> {
    const rows = await db
      .select({ payee: schema.records.payee })
      .from(schema.records)
      .where(
        and(not(schema.records.deleted), recordFilterConditions(RANGE, text)),
      )
      .orderBy(asc(schema.records.payee))
    return rows.map((row) => row.payee)
  }

  it('takes the records the span covers, its first moment included and its last excluded', async () => {
    await store(
      { payee: 'before', datetime: new Date('2026-02-28T23:59:59.999Z') },
      { payee: 'first', datetime: RANGE.from },
      { payee: 'last', datetime: new Date('2026-03-31T23:59:59.999Z') },
      { payee: 'after', datetime: RANGE.to },
    )

    expect(await payees('')).toEqual(['first', 'last'])
  })

  it('takes a record whose payee or description contains the text, ignoring case', async () => {
    await store(
      { payee: 'Blue Bottle COFFEE' },
      { payee: 'Rent', description: 'coffee machine' },
      { payee: 'Rent', description: 'nothing to do with it' },
      { payee: null, description: null },
    )

    expect(await payees('coffee')).toEqual(['Blue Bottle COFFEE', 'Rent'])
  })

  it('searches for the text literally, not as a pattern', async () => {
    // ilike reads % and _ as wildcards
    await store({ payee: 'Tip 50% service' }, { payee: 'Rent' })

    expect(await payees('50%')).toEqual(['Tip 50% service'])
    expect(await payees('%')).toEqual(['Tip 50% service'])
    expect(await payees('R_nt')).toEqual([])
  })

  it('searches for a backslash literally', async () => {
    // the backslash is ilike's escape character, so it must be escaped before the wildcards
    await store({ payee: 'C:\\Users' }, { payee: 'Rent' })

    expect(await payees('\\')).toEqual(['C:\\Users'])
  })

  it('takes every record the span covers when there is no text to search for', async () => {
    await store({ payee: 'Rent' }, { payee: null })

    expect(await payees('   ')).toEqual(['Rent', null])
  })
})

describe('recordQueryInputs', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  /**
   * Count how often a computed query reading the inputs is built. Like the live query, which subscribes again on every rebuild
   */
  function countRebuilds(filter: Ref<RecordFilter>) {
    const { range, span, text } = recordQueryInputs(() => filter.value)
    let built = 0
    const query = computed(() => {
      built++
      return `${span.value.type} ${range.value.from.toISOString()}..${range.value.to.toISOString()} ${text.value}`
    })
    query.value
    return {
      get count() {
        query.value
        return built
      },
      get query() {
        return query.value
      },
    }
  }

  /**
   * Let the span changes reach the queries. A second is past the debounce but before the clock ticks
   */
  async function settle() {
    await vi.advanceTimersByTimeAsync(1000)
  }

  it('keeps the current period open past the present moment as time goes on', async () => {
    const filter = ref(defaultRecordFilter())
    const { range } = recordQueryInputs(() => filter.value)

    await vi.advanceTimersByTimeAsync(2 * 60 * 60 * 1000)

    expect(range.value.to.getTime()).toBeGreaterThan(Date.now())
  })

  it('builds the query again at once when the span changes after a quiet moment', async () => {
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, spanIndex: MONTH }
    await nextTick()

    expect(rebuilds.count).toBe(2)
  })

  it('skips the periods in between when the user steps through several quickly', async () => {
    const filter = ref({ ...defaultRecordFilter(), spanIndex: MONTH })
    const rebuilds = countRebuilds(filter)

    for (const page of [1, 2, 3]) {
      filter.value = { ...filter.value, page }
      await nextTick()
      await vi.advanceTimersByTimeAsync(50)
    }
    expect(rebuilds.count).toBe(2)
    await settle()

    expect(rebuilds.count).toBe(3)
    const last = countRebuilds(ref({ ...filter.value }))
    expect(rebuilds.query).toBe(last.query)
  })

  it('builds the query again when a day of the custom range changes', async () => {
    const filter = ref({
      ...defaultRecordFilter(),
      spanIndex: CUSTOM,
      from: '2026-09-01',
      to: '2026-11-30',
    })
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, to: '2026-12-01' }
    await settle()

    expect(rebuilds.count).toBe(2)
  })

  it('builds the query again when the start of a cycle changes', async () => {
    const filter = ref({
      ...defaultRecordFilter(),
      spanIndex: MONTH_FROM,
      start: 25,
    })
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, start: 10 }
    await settle()

    expect(rebuilds.count).toBe(2)
  })

  it('builds the query again at once when the text changes', async () => {
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, text: 'coffee' }
    await nextTick()

    expect(rebuilds.count).toBe(2)
  })

  it('keeps the query when a filter applied in memory changes', async () => {
    // any change to the route's query gives a new filter object
    // a query reading the whole filter would subscribe again on every ticked account
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, accountIds: ['a'] }
    filter.value = { ...filter.value, categoryIds: ['c'] }
    filter.value = { ...filter.value, kind: 'income' }
    await settle()

    expect(rebuilds.count).toBe(1)
  })
})
