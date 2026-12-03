import { Settings } from 'luxon'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  contentRows,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import {
  DEBTS_PAID,
  DEBTS_RECEIVED,
  DEFAULT_CATEGORY_PATHS,
  defaultCategoryId,
  KEYED_CATEGORY_PATHS,
  MAX_CATEGORY_DEPTH,
} from '../categories'
import { occurrenceId } from '../recurrence'
import { ENVELOPE_PATHS } from './budgetbakers'
import { nameColor } from '~/utils'
import { detectImport } from './registry'
import { ImportError } from './types'

const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(1),
}

const ACCOUNT = '-Account_cash'
const OTHER_ACCOUNT = '-Account_savings'
const GROCERIES = '-Category_groceries'
// a business category. our template has nothing for it
const UNKNOWN_CATEGORY = '-Category_products'
const LABEL = '-HashTag_holiday'
const STANDING_ORDER = '-StandingOrder_rent'
const DEBT = '-Debt_alice'

const JANUARY = '2026-01-10T00:00:00.000Z'

function doc(id: string, fields: Record<string, unknown> = {}) {
  return { _doc_id_rev: `${id}::1-abc`, ...fields }
}

function account(id: string, over: Record<string, unknown> = {}) {
  return doc(id, { name: 'Cash', color: '#aabbcc', initRefAmount: 0, ...over })
}

function record(id: string, over: Record<string, unknown> = {}) {
  return doc(id, {
    accountId: ACCOUNT,
    categoryId: GROCERIES,
    refAmount: 1234,
    type: 1,
    recordDate: '2026-01-15T10:00:00.000Z',
    ...over,
  })
}

function file(over: Record<string, unknown> = {}) {
  return JSON.stringify({
    Account: [account(ACCOUNT)],
    HashTag: [doc(LABEL, { name: 'Holiday', color: '#112233' })],
    Category: [
      doc(GROCERIES, { name: 'Épicerie', envelopeId: 1000 }),
      doc(UNKNOWN_CATEGORY, { name: 'Ventes', envelopeId: 30000 }),
    ],
    StandingOrder: [],
    Debt: [],
    Record: [record('-Record_shop')],
    ...over,
  })
}

function contentsOf(
  text: string,
  categoryNames: Partial<Record<string, string>> = {},
): Map<ClientSyncTable, Row[]> {
  return detectImport(text).build(WALLET, 'CHF', categoryNames)
}

function oneOf(text: string, name: SyncTableName): Row {
  const rows = contentRows(contentsOf(text), name)
  expect(rows).toHaveLength(1)
  return rows[0]!
}

describe('the budgetbakers format', () => {
  it('recognises a file budgetbakers wrote', () => {
    const detection = detectImport(file())
    expect(detection.formatName).toBe('budgetbakers')
    expect(detection.formatVersion).toBe(null)
  })

  it('leaves out a record budgetbakers deleted', () => {
    const text = file({
      Record: [
        record('-Record_shop'),
        record('-Record_gone', { _deleted: true }),
      ],
    })
    expect(detectImport(text).recordCount).toBe(1)
    expect(contentRows(contentsOf(text), 'records')).toHaveLength(1)
  })

  it('does not recognise a file holding no accounts and no records', () => {
    let reason = 'accepted'
    try {
      detectImport(JSON.stringify({ Account: {} }))
    } catch (error) {
      reason = error instanceof ImportError ? error.reason : `threw ${error}`
    }
    expect(reason).toBe('unsupported')
  })
})

describe('a budgetbakers account', () => {
  it("and a label take the colour of their name when we can't read the file's colour", () => {
    const contents = contentsOf(
      file({
        Account: [account(ACCOUNT, { color: 'not a colour' })],
        HashTag: [doc(LABEL, { name: 'Holiday', color: '' })],
      }),
    )
    expect(contentRows(contents, 'accounts')[0]!.color).toBe(nameColor('Cash'))
    expect(contentRows(contents, 'labels')[0]!.color).toBe(nameColor('Holiday'))
  })

  it('keeps its name and colour', () => {
    const row = oneOf(file(), 'accounts')
    expect(row.name).toBe('Cash')
    expect(row.color).toBe('#aabbcc')
    expect(row.walletId).toBe(WALLET.id)
  })

  it('uses the wallet currency by default', () => {
    expect(oneOf(file(), 'accounts').currency).toBe('CHF')
  })

  it('keeps its own currency, known or not', () => {
    const known = file({ Account: [account(ACCOUNT, { currency: 'eur' })] })
    const custom = file({ Account: [account(ACCOUNT, { currency: 'USDT' })] })
    expect(oneOf(known, 'accounts').currency).toBe('EUR')
    expect(oneOf(custom, 'accounts').currency).toBe('USDT')
  })

  it('books its initial balance as an adjustment, dated on its oldest record', () => {
    const text = file({ Account: [account(ACCOUNT, { initRefAmount: 5000 })] })
    const records = contentRows(contentsOf(text), 'records')
    const adjustment = records.find(
      (row) =>
        row.categoryId === defaultCategoryId(WALLET.idKey, 'Adjustments'),
    )
    expect(adjustment!.value).toBe('50.00')
    expect(adjustment!.datetime).toEqual(new Date('2026-01-15T10:00:00.000Z'))
  })

  it('books no adjustment for an initial balance of zero', () => {
    const records = contentRows(contentsOf(file()), 'records')
    expect(
      records.some(
        (row) =>
          row.categoryId === defaultCategoryId(WALLET.idKey, 'Adjustments'),
      ),
    ).toBe(false)
  })

  it('leaves out an account budgetbakers deleted, and the records it held', () => {
    const text = file({
      Account: [account(ACCOUNT, { _deleted: true })],
    })
    expect(contentRows(contentsOf(text), 'accounts')).toEqual([])
    expect(contentRows(contentsOf(text), 'records')).toEqual([])
  })
})

describe('a budgetbakers record', () => {
  it('is filed under the default category its budgetbakers category maps to', () => {
    expect(oneOf(file(), 'records').categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries'),
    )
  })

  it('is filed under a category of the default template for every budgetbakers envelope we know', () => {
    for (const path of Object.values(ENVELOPE_PATHS)) {
      expect(DEFAULT_CATEGORY_PATHS).toContain(path)
    }
  })

  it('maps every budgetbakers envelope at most two levels deep, so a category the user created still fits under it', () => {
    for (const path of Object.values(ENVELOPE_PATHS)) {
      expect(path.split('/').length).toBeLessThan(MAX_CATEGORY_DEPTH)
    }
  })

  it('is filed under Others where this app does not know its category', () => {
    const text = file({
      Record: [record('-Record_shop', { categoryId: UNKNOWN_CATEGORY })],
    })
    expect(oneOf(text, 'records').categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Others'),
    )
  })

  it('is an expense unless budgetbakers marked it as income', () => {
    expect(oneOf(file(), 'records').value).toBe('-12.34')
    const income = file({
      Record: [record('-Record_wage', { type: 0 })],
    })
    expect(oneOf(income, 'records').value).toBe('12.34')
  })

  it('keeps its payee and note only when it has them', () => {
    const text = file({
      Record: [record('-Record_shop', { payee: 'Shop', note: 'weekly' })],
    })
    const row = oneOf(text, 'records')
    expect(row.payee).toBe('Shop')
    expect(row.description).toBe('weekly')
    expect(oneOf(file(), 'records').payee).toBe(null)
  })

  it('carries over the labels it held', () => {
    const text = file({
      Record: [record('-Record_shop', { labels: [LABEL] })],
    })
    const contents = contentsOf(text)
    const [link] = contentRows(contents, 'record_labels')
    expect(link!.recordId).toBe(contentRows(contents, 'records')[0]!.id)
    expect(link!.labelId).toBe(contentRows(contents, 'labels')[0]!.id)
  })

  it('points at the debt it references', () => {
    const text = file({
      Debt: [doc(DEBT, { name: 'Alice', remainingAmount: 2000 })],
      Record: [record('-Record_shop', { refObjects: [{ id: DEBT }] })],
    })
    const contents = contentsOf(text)
    expect(contentRows(contents, 'records')[0]!.debtId).toBe(
      contentRows(contents, 'debts')[0]!.id,
    )
  })

  it('files a debt record under the debt category of the way its money goes', () => {
    const text = file({
      Debt: [doc(DEBT, { name: 'Alice' })],
      Record: [
        record('-Record_lent', { refObjects: [{ id: DEBT }] }),
        record('-Record_repaid', { refObjects: [{ id: DEBT }], type: 0 }),
      ],
    })
    const [lent, repaid] = contentRows(contentsOf(text), 'records')
    expect(lent!.categoryId).toBe(
      defaultCategoryId(WALLET.idKey, KEYED_CATEGORY_PATHS[DEBTS_PAID]!),
    )
    expect(repaid!.categoryId).toBe(
      defaultCategoryId(WALLET.idKey, KEYED_CATEGORY_PATHS[DEBTS_RECEIVED]!),
    )
  })
})

describe('a budgetbakers transfer', () => {
  it('files both halves under the transfers category, each pointing at the other', () => {
    const text = file({
      Account: [account(ACCOUNT), account(OTHER_ACCOUNT, { name: 'Savings' })],
      Record: [
        record('-Record_out', { transfer: true, transferId: 'pair-1' }),
        record('-Record_in', {
          transfer: true,
          transferId: 'pair-1',
          accountId: OTHER_ACCOUNT,
          type: 0,
        }),
      ],
    })
    const records = contentRows(contentsOf(text), 'records')
    expect(records).toHaveLength(2)
    for (const row of records) {
      expect(row.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Transfers'))
    }
    expect(records[0]!.transferId).toBe(records[1]!.id)
    expect(records[1]!.transferId).toBe(records[0]!.id)
  })

  it('imports a half without its counterpart as an outside transfer', () => {
    const text = file({
      Record: [record('-Record_out', { transfer: true, transferId: 'pair-1' })],
    })
    const row = oneOf(text, 'records')
    expect(row.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Transfers'))
    expect(row.transferId).toBe(null)
  })
})

describe('a budgetbakers standing order', () => {
  beforeEach(() => {
    Settings.defaultZone = 'Europe/Zurich'
  })

  afterEach(() => {
    Settings.defaultZone = 'system'
  })

  function withStandingOrder(over: Record<string, unknown> = {}) {
    return file({
      StandingOrder: [
        doc(STANDING_ORDER, {
          accountId: ACCOUNT,
          categoryId: GROCERIES,
          labels: [LABEL],
          name: 'Rent',
          amount: 150000,
          type: 1,
          note: 'landlord',
          generateFromDate: JANUARY,
          recurrenceRule: 'FREQ=MONTHLY;WKST=MO',
          ...over,
        }),
      ],
      Record: [],
    })
  }

  it('becomes a planned payment with its amount, and its schedule in the zone of this device and in the form the record form writes', () => {
    const row = oneOf(withStandingOrder(), 'planned')
    expect(row.timezone).toBe('Europe/Zurich')
    expect(row.name).toBe('Rent')
    expect(row.value).toBe('-1500.00')
    expect(row.description).toBe('landlord')
    expect(row.startDate).toEqual(new Date(JANUARY))
    expect(row.recurrenceRule).toBe('FREQ=MONTHLY')
  })

  it('is income when budgetbakers types it as income', () => {
    expect(oneOf(withStandingOrder({ type: 0 }), 'planned').value).toBe(
      '1500.00',
    )
  })

  it('starts on its first occurrence when the file has no start date', () => {
    const text = withStandingOrder({
      generateFromDate: undefined,
      items: [{ originalDate: '2026-02-10T00:00:00.000Z' }],
    })
    expect(oneOf(text, 'planned').startDate).toEqual(
      new Date('2026-02-10T00:00:00.000Z'),
    )
  })

  it('starts on its creation date when the file has neither a start date nor an occurrence', () => {
    const text = withStandingOrder({
      generateFromDate: undefined,
      reservedCreatedAt: '2026-03-01T00:00:00.000Z',
    })
    expect(oneOf(text, 'planned').startDate).toEqual(
      new Date('2026-03-01T00:00:00.000Z'),
    )
  })

  it('carries over the labels it held', () => {
    const contents = contentsOf(withStandingOrder())
    const [link] = contentRows(contents, 'planned_labels')
    expect(link!.plannedId).toBe(contentRows(contents, 'planned')[0]!.id)
  })

  it('is left out when budgetbakers deleted it and it holds no occurrence', () => {
    expect(
      contentRows(contentsOf(withStandingOrder({ _deleted: true })), 'planned'),
    ).toEqual([])
  })

  it('is kept when budgetbakers deleted it but it still holds occurrences', () => {
    const text = withStandingOrder({
      _deleted: true,
      items: [{ originalDate: JANUARY, dismissed: true }],
    })
    expect(contentRows(contentsOf(text), 'planned')).toHaveLength(1)
  })

  it('derives a dismissed occurrence from the planned payment it belongs to', () => {
    const text = withStandingOrder({
      items: [{ originalDate: JANUARY, dismissed: true }],
    })
    const contents = contentsOf(text)
    const planned = contentRows(contents, 'planned')[0]!
    const [entry] = contentRows(contents, 'planned_entries')
    expect(entry!.id).toBe(
      occurrenceId(planned.idKey as Uint8Array, new Date(JANUARY), 'entry'),
    )
    expect(entry!.plannedDate).toEqual(new Date(JANUARY))
  })

  it('derives the record of a validated occurrence from the planned payment it belongs to, rather than marking it dismissed', () => {
    const text = JSON.parse(withStandingOrder())
    text.StandingOrder[0].items = [
      { originalDate: JANUARY, recordIds: ['-Record_rent'] },
    ]
    text.Record = [
      record('-Record_rent', { refAmount: 150000, recordDate: JANUARY }),
    ]
    const contents = contentsOf(JSON.stringify(text))
    const planned = contentRows(contents, 'planned')[0]!
    const [row] = contentRows(contents, 'records')
    expect(contentRows(contents, 'planned_entries')).toEqual([])
    expect(row!.plannedId).toBe(planned.id)
    expect(row!.id).toBe(
      occurrenceId(planned.idKey as Uint8Array, new Date(JANUARY), 'records'),
    )
  })

  it('gives its own id to a record of a planned payment that matches no occurrence', () => {
    const text = JSON.parse(withStandingOrder())
    text.Record = [
      record('-Record_rent', { refObjects: [{ id: STANDING_ORDER }] }),
    ]
    const contents = contentsOf(JSON.stringify(text))
    const planned = contentRows(contents, 'planned')[0]!
    const [row] = contentRows(contents, 'records')
    expect(row!.plannedId).toBe(planned.id)
    expect(row!.id).not.toBe(
      occurrenceId(
        planned.idKey as Uint8Array,
        new Date('2026-01-15T10:00:00.000Z'),
        'records',
      ),
    )
  })
})

describe('a budgetbakers debt', () => {
  it('keeps its payee and note, but not its amount', () => {
    const text = file({
      Debt: [
        doc(DEBT, { name: 'Alice', note: 'lunch', remainingAmount: 2000 }),
      ],
    })
    const row = oneOf(text, 'debts')
    expect(row.payee).toBe('Alice')
    expect(row.description).toBe('lunch')
    expect(row.walletId).toBe(WALLET.id)
    expect(row).not.toHaveProperty('value')
  })

  it('is left out when budgetbakers deleted it', () => {
    const text = file({ Debt: [doc(DEBT, { name: 'Alice', _deleted: true })] })
    expect(contentRows(contentsOf(text), 'debts')).toEqual([])
  })
})

describe('the categories of a budgetbakers import', () => {
  const SHOPPING = defaultCategoryId(WALLET.idKey, 'Shopping')
  const WELLNESS = defaultCategoryId(
    WALLET.idKey,
    'Life, entertainement/Wellness, beauty',
  )

  function categoriesOf(categories: object[], records: object[] = []) {
    return contentRows(
      contentsOf(file({ Category: categories, Record: records })),
      'categories',
    )
  }

  function byId(rows: Row[], id: string): Row {
    const row = rows.find((category) => category.id === id)
    expect(row).toBeDefined()
    return row!
  }

  it('are the default template when the user changed nothing in budgetbakers', () => {
    const rows = categoriesOf([
      doc(GROCERIES, { name: 'Épicerie', envelopeId: 1000 }),
    ])
    expect(rows.map((row) => row.id).sort()).toEqual(
      DEFAULT_CATEGORY_PATHS.map((path) =>
        defaultCategoryId(WALLET.idKey, path),
      ).sort(),
    )
    expect(
      byId(rows, defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries'))
        .name,
    ).toBe('Groceries')
  })

  it('keep the translated names of the keyed categories', () => {
    const contents = contentsOf(file(), { [DEBTS_PAID]: 'Prêts, intérêts' })
    const rows = contentRows(contents, 'categories')
    const debts = byId(
      rows,
      defaultCategoryId(WALLET.idKey, KEYED_CATEGORY_PATHS[DEBTS_PAID]!),
    )
    expect(debts.name).toBe('Prêts, intérêts')
    expect(debts.key).toBe(DEBTS_PAID)
  })

  it('take the name and colour the user gave a budgetbakers category', () => {
    const rows = categoriesOf([
      doc(GROCERIES, {
        name: 'Courses',
        envelopeId: 1000,
        customName: true,
        color: '#26C6DA',
        customColor: true,
      }),
    ])
    const groceries = byId(
      rows,
      defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries'),
    )
    expect(groceries.name).toBe('Courses')
    expect(groceries.color).toBe('#26c6da')
  })

  it('keep their key when the user renamed the budgetbakers category', () => {
    const rows = categoriesOf([
      doc('-Category_loans', {
        name: 'Emprunts',
        envelopeId: 8002,
        customName: true,
      }),
    ])
    const debts = byId(
      rows,
      defaultCategoryId(WALLET.idKey, KEYED_CATEGORY_PATHS[DEBTS_PAID]!),
    )
    expect(debts.name).toBe('Emprunts')
    expect(debts.key).toBe(DEBTS_PAID)
  })

  it('keep the translated name of a keyed category the user only recoloured', () => {
    const contents = contentsOf(
      file({
        Category: [
          doc('-Category_loans', {
            name: 'Prêts, intérêts',
            envelopeId: 8002,
            color: '#123456',
            customColor: true,
          }),
        ],
      }),
      { [DEBTS_PAID]: 'Prêts' },
    )
    const debts = byId(
      contentRows(contents, 'categories'),
      defaultCategoryId(WALLET.idKey, KEYED_CATEGORY_PATHS[DEBTS_PAID]!),
    )
    expect(debts.name).toBe('Prêts')
    expect(debts.color).toBe('#123456')
  })

  it('keep the template colour when budgetbakers has a colour we cannot read', () => {
    const template = byId(
      categoriesOf([]),
      defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries'),
    )
    const rows = categoriesOf([
      doc(GROCERIES, {
        name: 'Épicerie',
        envelopeId: 1000,
        color: 'not a colour',
        customColor: true,
      }),
    ])
    expect(byId(rows, template.id as string).color).toBe(template.color)
  })

  it('ignore the changes to a budgetbakers category we do not map', () => {
    const rows = categoriesOf([
      doc('-Category_unknown', {
        name: 'Mystère',
        envelopeId: 20003,
        customName: true,
      }),
    ])
    expect(byId(rows, defaultCategoryId(WALLET.idKey, 'Others')).name).toBe(
      'Others',
    )
  })

  it('gain a subcategory for each category the user created in budgetbakers, holding its records', () => {
    const contents = contentsOf(
      file({
        Category: [
          doc('-Category_custom', {
            name: 'Test custom',
            envelopeId: 1002,
            customCategory: true,
            color: '#26C6DA',
          }),
        ],
        Record: [record('-Record_drink', { categoryId: '-Category_custom' })],
      }),
    )
    const rows = contentRows(contents, 'categories')
    const bar = byId(
      rows,
      defaultCategoryId(WALLET.idKey, 'Food, drinks/Bar, cafe'),
    )
    const custom = rows.find((row) => row.name === 'Test custom')!
    expect(custom.categoryId).toBe(bar.id)
    expect(custom.color).toBe('#26c6da')
    expect(custom.icon).toBe(bar.icon)
    expect(custom.key).toBe(null)
    expect(contentRows(contents, 'records')[0]!.categoryId).toBe(custom.id)
  })

  it('file a category the user created under Others when we do not map its budgetbakers category', () => {
    const rows = categoriesOf([
      doc('-Category_custom', {
        name: 'Ventes',
        envelopeId: 30000,
        customCategory: true,
      }),
    ])
    const custom = rows.find((row) => row.name === 'Ventes')!
    expect(custom.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Others'))
  })

  it('gain a subcategory for a changed budgetbakers category that only resembles one of ours, holding its records', () => {
    const contents = contentsOf(
      file({
        Category: [
          doc('-Category_kids', {
            name: 'Enfants',
            envelopeId: 2003,
            customName: true,
          }),
        ],
        Record: [record('-Record_toy', { categoryId: '-Category_kids' })],
      }),
    )
    const rows = contentRows(contents, 'categories')
    const kids = rows.find((row) => row.name === 'Enfants')!
    expect(kids.categoryId).toBe(SHOPPING)
    expect(byId(rows, SHOPPING).name).toBe('Shopping')
    expect(contentRows(contents, 'records')[0]!.categoryId).toBe(kids.id)
  })

  it('give a subcategory the colour its parent ends up with, wherever the parent comes in the file', () => {
    const rows = categoriesOf([
      doc('-Category_kids', {
        name: 'Enfants',
        envelopeId: 2003,
        customName: true,
      }),
      doc('-Category_shopping', {
        name: 'Achats',
        envelopeId: 2010,
        color: '#654321',
        customColor: true,
      }),
    ])
    expect(rows.find((row) => row.name === 'Enfants')!.color).toBe('#654321')
  })

  it('hang a created category under the subcategory of a changed budgetbakers category', () => {
    const rows = categoriesOf([
      doc('-Category_kids', {
        name: 'Enfants',
        envelopeId: 2003,
        customName: true,
      }),
      doc('-Category_toys', {
        name: 'Jouets',
        envelopeId: 2003,
        customCategory: true,
      }),
    ])
    const kids = rows.find((row) => row.name === 'Enfants')!
    expect(rows.find((row) => row.name === 'Jouets')!.categoryId).toBe(kids.id)
  })

  it('hang a created category one level higher when the subcategory of a changed budgetbakers category is already at the deepest level', () => {
    const rows = categoriesOf([
      doc('-Category_beauty', {
        name: 'Beauté',
        envelopeId: 2002,
        customName: true,
      }),
      doc('-Category_nails', {
        name: 'Ongles',
        envelopeId: 2002,
        customCategory: true,
      }),
    ])
    expect(rows.find((row) => row.name === 'Beauté')!.categoryId).toBe(WELLNESS)
    expect(rows.find((row) => row.name === 'Ongles')!.categoryId).toBe(WELLNESS)
  })
})
