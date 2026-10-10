import { and, asc, not } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { computed, ref, type Ref } from 'vue'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  clearedRecordFilter,
  defaultRecordFilter,
  matchesRecordFilter,
  parseRecordFilter,
  recordFilterActive,
  recordFilterConditions,
  recordFilterQuery,
  recordQueryInputs,
  type RecordFilter,
} from './recordFilter'
import { DEFAULT_SPAN, spanIndexFromKey } from './spans'
import type { Money } from './money'

const ACCOUNT = '00000000-0000-4000-8000-00000000000a'
const OTHER_ACCOUNT = '00000000-0000-4000-8000-00000000000b'
const CATEGORY = '00000000-0000-4000-8000-0000000000a1'
const OTHER_CATEGORY = '00000000-0000-4000-8000-0000000000a2'
const LABEL = '00000000-0000-4000-8000-0000000000b1'
const OTHER_LABEL = '00000000-0000-4000-8000-0000000000b2'

const MONTH = spanIndexFromKey('month')!
const THIRTY_DAYS = spanIndexFromKey('30days')!

function record(overrides: Partial<schema.Record> = {}): schema.Record {
  return {
    id: crypto.randomUUID(),
    accountId: ACCOUNT,
    categoryId: CATEGORY,
    debtId: null,
    transferId: null,
    plannedId: null,
    value: '-4.5000' as Money,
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
  it('reads an empty query as the filter the page starts on', () => {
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

  it('names the same id once however many times the query repeats it', () => {
    const parsed = parseRecordFilter({
      accounts: `${ACCOUNT},${ACCOUNT},,${OTHER_ACCOUNT}`,
    })

    expect(parsed.accountIds).toEqual([ACCOUNT, OTHER_ACCOUNT])
  })

  it('keeps an id the wallet may no longer hold, so a link narrows to nothing rather than to everything', () => {
    expect(parseRecordFilter({ accounts: 'not-an-id' }).accountIds).toEqual([
      'not-an-id',
    ])
  })

  it('reads the span by name, so reordering the spans cannot change what a link means', () => {
    expect(parseRecordFilter({ span: 'month' }).spanIndex).toBe(MONTH)
  })

  it('falls back to the default span for a name no span carries', () => {
    expect(parseRecordFilter({ span: 'fortnight' }).spanIndex).toBe(
      DEFAULT_SPAN,
    )
  })

  it('reads how many periods back the page is', () => {
    expect(parseRecordFilter({ span: 'month', page: '3' }).page).toBe(3)
  })

  it('starts on the current period for a page that is not a count of them', () => {
    // the page is multiplied into a date, and luxon throws on a page that is not a number at all, which would take the whole page down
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

  it('starts on the current period for a duration span, which has nothing to page through', () => {
    expect(parseRecordFilter({ span: '30days', page: '3' }).page).toBe(0)
  })

  it('reads which side of zero the records have to be on', () => {
    expect(parseRecordFilter({ sign: 'income' }).sign).toBe('income')
    expect(parseRecordFilter({ sign: 'expense' }).sign).toBe('expense')
  })

  it('narrows to neither side for a sign that is neither', () => {
    expect(parseRecordFilter({ sign: 'both' }).sign).toBe(null)
  })

  it('reads the text to search for', () => {
    expect(parseRecordFilter({ q: '  coffee ' }).text).toBe('coffee')
  })

  it('reads the first value of a key the query repeats', () => {
    // the browser allows ?q=a&q=b, which vue-router hands over as an array
    expect(parseRecordFilter({ q: ['coffee', 'tea'] }).text).toBe('coffee')
  })
})

describe('recordFilterQuery', () => {
  it('writes nothing for the filter the page starts on', () => {
    expect(recordFilterQuery(defaultRecordFilter())).toEqual({})
  })

  it('round-trips every field it wrote', () => {
    const original = filter({
      accountIds: [ACCOUNT, OTHER_ACCOUNT],
      categoryIds: [CATEGORY],
      labelIds: [LABEL],
      sign: 'expense',
      text: 'coffee',
      spanIndex: MONTH,
      page: 2,
    })

    expect(parseRecordFilter(recordFilterQuery(original))).toEqual(original)
  })

  it('leaves out every field the user did not narrow', () => {
    expect(recordFilterQuery(filter({ text: 'coffee' }))).toEqual({
      q: 'coffee',
    })
  })

  it('writes the keys in one order, so the same view is always the same link', () => {
    const query = recordFilterQuery(
      filter({
        accountIds: [ACCOUNT],
        categoryIds: [CATEGORY],
        labelIds: [LABEL],
        sign: 'income',
        text: 'coffee',
        spanIndex: MONTH,
        page: 1,
      }),
    )

    expect(Object.keys(query)).toEqual([
      'accounts',
      'categories',
      'labels',
      'sign',
      'q',
      'span',
      'page',
    ])
  })

  it('leaves out the page of a duration span, which has nothing to page through', () => {
    const query = recordFilterQuery(filter({ spanIndex: THIRTY_DAYS, page: 2 }))

    expect(query.page).toBe(undefined)
  })
})

describe('recordFilterActive', () => {
  it('says nothing is narrowed on the filter the page starts on', () => {
    expect(recordFilterActive(defaultRecordFilter())).toBe(false)
  })

  it('says something is narrowed for each of the fields the clear button clears', () => {
    expect(recordFilterActive(filter({ accountIds: [ACCOUNT] }))).toBe(true)
    expect(recordFilterActive(filter({ categoryIds: [CATEGORY] }))).toBe(true)
    expect(recordFilterActive(filter({ labelIds: [LABEL] }))).toBe(true)
    expect(recordFilterActive(filter({ sign: 'income' }))).toBe(true)
    expect(recordFilterActive(filter({ text: 'coffee' }))).toBe(true)
  })

  it('reads an id the wallet no longer holds as narrowed, so the user can always clear their way back', () => {
    // the account select labels its values out of the wallet's accounts, so an id it cannot name shows as nothing selected
    expect(recordFilterActive(filter({ accountIds: ['gone'] }))).toBe(true)
  })

  it('says nothing is narrowed by the span, which has its own control', () => {
    expect(recordFilterActive(filter({ spanIndex: MONTH, page: 3 }))).toBe(
      false,
    )
  })
})

describe('clearedRecordFilter', () => {
  it('clears every field the filter has but the span, which has its own control', () => {
    expect(clearedRecordFilter()).toEqual({
      accountIds: [],
      categoryIds: [],
      labelIds: [],
      sign: null,
      text: '',
    })
  })

  it('says nothing about the span, so clearing cannot put back a span the user chose', () => {
    const cleared = clearedRecordFilter()

    expect('spanIndex' in cleared).toBe(false)
    expect('page' in cleared).toBe(false)
  })
})

describe('matchesRecordFilter', () => {
  const every = new Set<string>()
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

  it('takes a record of a category the set names', () => {
    const categories = new Set([CATEGORY])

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

  it('takes only what came in when the filter asks for income', () => {
    const income = filter({ sign: 'income' })

    expect(
      matchesRecordFilter(
        record({ value: '12.0000' }),
        income,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ value: '-12.0000' }),
        income,
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes only what went out when the filter asks for expenses', () => {
    const expense = filter({ sign: 'expense' })

    expect(
      matchesRecordFilter(
        record({ value: '-12.0000' }),
        expense,
        every,
        noLabels,
      ),
    ).toBe(true)
    expect(
      matchesRecordFilter(
        record({ value: '12.0000' }),
        expense,
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('leaves a record worth nothing out of both income and expenses', () => {
    // an adjustment that corrected nothing is on neither side of zero, so naming either side leaves it out
    expect(
      matchesRecordFilter(
        record({ value: '0.0000' }),
        filter({ sign: 'income' }),
        every,
        noLabels,
      ),
    ).toBe(false)
    expect(
      matchesRecordFilter(
        record({ value: '0.0000' }),
        filter({ sign: 'expense' }),
        every,
        noLabels,
      ),
    ).toBe(false)
  })

  it('takes a record carrying any one of the labels the filter names', () => {
    const narrowed = filter({ labelIds: [LABEL, OTHER_LABEL] })

    expect(
      matchesRecordFilter(record(), narrowed, every, new Set([OTHER_LABEL])),
    ).toBe(true)
  })

  it('leaves out a record carrying none of the labels the filter names', () => {
    const narrowed = filter({ labelIds: [LABEL] })

    expect(
      matchesRecordFilter(record(), narrowed, every, new Set([OTHER_LABEL])),
    ).toBe(false)
    expect(matchesRecordFilter(record(), narrowed, every, noLabels)).toBe(false)
  })

  it('takes a record whatever labels it carries when the filter names none', () => {
    expect(
      matchesRecordFilter(
        record(),
        defaultRecordFilter(),
        every,
        new Set([LABEL]),
      ),
    ).toBe(true)
  })

  it('takes a record worth nothing when neither side is asked for', () => {
    expect(
      matchesRecordFilter(
        record({ value: '0.0000' }),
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

  it('takes a record whose payee or description holds the text, whatever case either is written in', async () => {
    await store(
      { payee: 'Blue Bottle COFFEE' },
      { payee: 'Rent', description: 'coffee machine' },
      { payee: 'Rent', description: 'nothing to do with it' },
      { payee: null, description: null },
    )

    expect(await payees('coffee')).toEqual(['Blue Bottle COFFEE', 'Rent'])
  })

  it('searches for the text the user typed rather than reading it as a pattern', async () => {
    // ilike reads % and _ as wildcards, so "50%" would otherwise take every record
    await store({ payee: 'Tip 50% service' }, { payee: 'Rent' })

    expect(await payees('50%')).toEqual(['Tip 50% service'])
    // the one record holding a literal % comes back, rather than every record a wildcard would take
    expect(await payees('%')).toEqual(['Tip 50% service'])
    expect(await payees('R_nt')).toEqual([])
  })

  it('searches for a backslash the user typed as one character', async () => {
    // the backslash is ilike's own escape, so escaping it after the wildcards would escape the escapes
    await store({ payee: 'C:\\Users' }, { payee: 'Rent' })

    expect(await payees('\\')).toEqual(['C:\\Users'])
  })

  it('takes every record the span covers when there is no text to search for', async () => {
    await store({ payee: 'Rent' }, { payee: null })

    expect(await payees('   ')).toEqual(['Rent', null])
  })
})

describe('recordQueryInputs', () => {
  /**
   * Counts how often a query built from the inputs would be built again, the way the live query's getter is re-evaluated and resubscribed whenever anything it reads changes
   */
  function countRebuilds(filter: Ref<RecordFilter>) {
    const { range, text } = recordQueryInputs(() => filter.value)
    let built = 0
    const query = computed(() => {
      built++
      return `${range.value.from.toISOString()}..${range.value.to.toISOString()} ${text.value}`
    })
    query.value
    return {
      get count() {
        query.value
        return built
      },
    }
  }

  it('builds the query again when the span changes', () => {
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, spanIndex: MONTH }

    expect(rebuilds.count).toBe(2)
  })

  it('builds the query again when the page changes', () => {
    const filter = ref({ ...defaultRecordFilter(), spanIndex: MONTH })
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, page: 1 }

    expect(rebuilds.count).toBe(2)
  })

  it('builds the query again when the text changes', () => {
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, text: 'coffee' }

    expect(rebuilds.count).toBe(2)
  })

  it('leaves the query alone when what narrows in memory changes', () => {
    // the whole filter is one object read off the route's query, so it is a new object whenever any part of it changes. a query reading it would be torn down and set up again in the worker holding the database every time the user ticks an account
    const filter = ref(defaultRecordFilter())
    const rebuilds = countRebuilds(filter)

    filter.value = { ...filter.value, accountIds: ['a'] }
    filter.value = { ...filter.value, categoryIds: ['c'] }
    filter.value = { ...filter.value, sign: 'income' }

    expect(rebuilds.count).toBe(1)
  })
})
