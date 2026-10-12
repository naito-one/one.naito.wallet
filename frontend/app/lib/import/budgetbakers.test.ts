import { describe, expect, it } from 'vitest'
import {
  contentRows,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { defaultCategoryId } from '../categories'
import { occurrenceId } from '../recurrence'
import { detectImport } from './registry'
import { ImportError } from './types'

const WALLET = '00000000-0000-4000-8000-000000000001'

const ACCOUNT = '-Account_cash'
const OTHER_ACCOUNT = '-Account_savings'
const GROCERIES = '-Category_alimentation'
const UNKNOWN_CATEGORY = '-Category_mystery'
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
      doc(GROCERIES, { name: 'Alimentation' }),
      doc(UNKNOWN_CATEGORY, { name: 'Something budgetbakers added later' }),
    ],
    StandingOrder: [],
    Debt: [],
    Record: [record('-Record_shop')],
    ...over,
  })
}

function contentsOf(text: string): Map<ClientSyncTable, Row[]> {
  return detectImport(text).build(WALLET, 'CHF')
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
  it('keeps its name and colour', () => {
    const row = oneOf(file(), 'accounts')
    expect(row.name).toBe('Cash')
    expect(row.color).toBe('#aabbcc')
    expect(row.walletId).toBe(WALLET)
  })

  it('uses the wallet currency by default', () => {
    expect(oneOf(file(), 'accounts').currency).toBe('CHF')
  })

  it('keeps its own currency when this app knows it', () => {
    const text = file({ Account: [account(ACCOUNT, { currency: 'EUR' })] })
    expect(oneOf(text, 'accounts').currency).toBe('EUR')
  })

  it('books its initial balance as an adjustment, dated on its oldest record', () => {
    const text = file({ Account: [account(ACCOUNT, { initRefAmount: 5000 })] })
    const records = contentRows(contentsOf(text), 'records')
    const adjustment = records.find(
      (row) => row.categoryId === defaultCategoryId(WALLET, 'Adjustments'),
    )
    expect(adjustment!.value).toBe('50.0000')
    expect(adjustment!.datetime).toEqual(new Date('2026-01-15T10:00:00.000Z'))
  })

  it('books no adjustment for an initial balance of zero', () => {
    const records = contentRows(contentsOf(file()), 'records')
    expect(
      records.some(
        (row) => row.categoryId === defaultCategoryId(WALLET, 'Adjustments'),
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
      defaultCategoryId(WALLET, 'Food, drinks/Groceries'),
    )
  })

  it('is filed under Others where this app does not know its category', () => {
    const text = file({
      Record: [record('-Record_shop', { categoryId: UNKNOWN_CATEGORY })],
    })
    expect(oneOf(text, 'records').categoryId).toBe(
      defaultCategoryId(WALLET, 'Others'),
    )
  })

  it('is an expense unless budgetbakers marked it as income', () => {
    expect(oneOf(file(), 'records').value).toBe('-12.3400')
    const income = file({
      Record: [record('-Record_wage', { type: 0 })],
    })
    expect(oneOf(income, 'records').value).toBe('12.3400')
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
      expect(row.categoryId).toBe(defaultCategoryId(WALLET, 'Transfers'))
    }
    expect(records[0]!.transferId).toBe(records[1]!.id)
    expect(records[1]!.transferId).toBe(records[0]!.id)
  })

  it('imports a half without its counterpart as an outside transfer', () => {
    const text = file({
      Record: [record('-Record_out', { transfer: true, transferId: 'pair-1' })],
    })
    const row = oneOf(text, 'records')
    expect(row.categoryId).toBe(defaultCategoryId(WALLET, 'Transfers'))
    expect(row.transferId).toBe(null)
  })
})

describe('a budgetbakers standing order', () => {
  function withStandingOrder(over: Record<string, unknown> = {}) {
    return file({
      StandingOrder: [
        doc(STANDING_ORDER, {
          accountId: ACCOUNT,
          categoryId: GROCERIES,
          labels: [LABEL],
          name: 'Rent',
          amount: -150000,
          note: 'landlord',
          generateFromDate: JANUARY,
          recurrenceRule: 'FREQ=MONTHLY',
          ...over,
        }),
      ],
      Record: [],
    })
  }

  it('becomes a planned payment with its schedule and its amount', () => {
    const row = oneOf(withStandingOrder(), 'planned')
    expect(row.name).toBe('Rent')
    expect(row.value).toBe('-1500.0000')
    expect(row.description).toBe('landlord')
    expect(row.startDate).toEqual(new Date(JANUARY))
    expect(row.recurrenceRule).toBe('FREQ=MONTHLY')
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
      occurrenceId(planned.id as string, new Date(JANUARY), 'entry'),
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
      occurrenceId(planned.id as string, new Date(JANUARY), 'records'),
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
        planned.id as string,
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
    expect(row.walletId).toBe(WALLET)
    expect(row).not.toHaveProperty('value')
  })

  it('is left out when budgetbakers deleted it', () => {
    const text = file({ Debt: [doc(DEBT, { name: 'Alice', _deleted: true })] })
    expect(contentRows(contentsOf(text), 'debts')).toEqual([])
  })
})
