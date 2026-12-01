import { describe, expect, it } from 'vitest'
import {
  contentRows,
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { defaultCategoryId } from './categories'
import { occurrenceId, occurrencesFrom } from './recurrence'
import { remapWallet } from './wallet'

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const WALLET = uuid(1)
const COPY = uuid(2)
const ACCOUNT = uuid(3)
const OTHER_ACCOUNT = uuid(4)
const CATEGORY = uuid(5)
const PLANNED = uuid(6)
const LABEL = uuid(7)

const JANUARY = new Date('2026-01-01T00:00:00.000Z')

const ID_KEY = new Uint8Array(32).fill(6)

const SOURCE = { id: WALLET, idKey: new Uint8Array(32).fill(1) }
const TARGET = { id: COPY, idKey: new Uint8Array(32).fill(2) }

function contentsOf(
  rows: Partial<Record<SyncTableName, Row[]>>,
): Map<ClientSyncTable, Row[]> {
  return new Map(
    Object.entries(rows).map(([name, list]) => [
      syncTables[name as SyncTableName],
      list!,
    ]),
  )
}

function account(id = ACCOUNT): Row {
  return {
    id,
    walletId: WALLET,
    name: 'Cash',
    color: '#fff',
    currency: 'CHF',
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
  }
}

function category(id = CATEGORY): Row {
  return {
    id,
    walletId: WALLET,
    categoryId: null,
    name: 'Groceries',
    color: '#fff',
    icon: 'x',
    key: null,
    opTime: JANUARY,
    deleted: false,
  }
}

function planned(over: Partial<Row> = {}): Row {
  return {
    id: PLANNED,
    accountId: ACCOUNT,
    toAccountId: null,
    categoryId: CATEGORY,
    debtId: null,
    name: 'Rent',
    value: '-100.0000',
    payee: null,
    description: null,
    startDate: JANUARY,
    recurrenceRule: 'FREQ=MONTHLY',
    timezone: 'UTC',
    autoValidate: false,
    idKey: ID_KEY,
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
    ...over,
  }
}

function record(over: Partial<Row> = {}): Row {
  return {
    id: uuid(99),
    accountId: ACCOUNT,
    categoryId: CATEGORY,
    debtId: null,
    transferId: null,
    plannedId: null,
    value: '-100.0000',
    payee: null,
    description: null,
    datetime: JANUARY,
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
    ...over,
  }
}

// second occurrence of the monthly schedule used by every fixture
const FEBRUARY = occurrencesFrom(JANUARY, 'FREQ=MONTHLY', 2, 'UTC')[1]!

describe('remapWallet', () => {
  it('gives a default category the id it has in the copy, and its records follow it', () => {
    const missing = defaultCategoryId(SOURCE.idKey, 'Others/Missing')
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category(missing)],
        records: [record({ categoryId: missing })],
      }),
      SOURCE,
      TARGET,
    )
    const copied = defaultCategoryId(TARGET.idKey, 'Others/Missing')
    expect(contentRows(copies, 'categories')[0]!.id).toBe(copied)
    expect(contentRows(copies, 'records')[0]!.categoryId).toBe(copied)
  })

  it('gives every row an identifier of its own and points it at the copy of the wallet', () => {
    const copies = remapWallet(
      contentsOf({ accounts: [account()], categories: [category()] }),
      SOURCE,
      TARGET,
    )
    const [copiedAccount] = contentRows(copies, 'accounts')
    expect(copiedAccount!.id).not.toBe(ACCOUNT)
    expect(copiedAccount!.walletId).toBe(COPY)
    expect(copiedAccount!.name).toBe('Cash')
  })

  it('leaves the op time off a copy, so the triggers stamp it as a new local write', () => {
    const copies = remapWallet(
      contentsOf({ accounts: [account()] }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'accounts')[0]).not.toHaveProperty('opTime')
  })

  it('points each reference at the copy of its target', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        records: [record()],
      }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'records')[0]!.accountId).toBe(
      contentRows(copies, 'accounts')[0]!.id,
    )
    expect(contentRows(copies, 'records')[0]!.categoryId).toBe(
      contentRows(copies, 'categories')[0]!.id,
    )
  })

  it('draws a key of its own for the copy of a planned payment', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned()],
      }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'planned')[0]!.idKey).not.toEqual(ID_KEY)
  })

  it("derives a validated occurrence's record from the copy of its planned payment", () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned()],
        records: [
          record({
            id: occurrenceId(ID_KEY, FEBRUARY, 'records'),
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
        ],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'planned')[0]!.idKey as Uint8Array
    expect(contentRows(copies, 'records')[0]!.id).toBe(
      occurrenceId(copiedKey, FEBRUARY, 'records'),
    )
  })

  it('derives both halves of a validated planned transfer from the copy of its planned payment', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account(), account(OTHER_ACCOUNT)],
        categories: [category()],
        planned: [planned({ toAccountId: OTHER_ACCOUNT })],
        records: [
          record({
            id: occurrenceId(ID_KEY, FEBRUARY, 'records'),
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
          record({
            id: occurrenceId(ID_KEY, FEBRUARY, 'records:in'),
            accountId: OTHER_ACCOUNT,
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
        ],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'planned')[0]!.idKey as Uint8Array
    const ids = contentRows(copies, 'records').map((row) => row.id)
    expect(ids).toEqual([
      occurrenceId(copiedKey, FEBRUARY, 'records'),
      occurrenceId(copiedKey, FEBRUARY, 'records:in'),
    ])
  })

  it('derives a dismissed occurrence from the copy of its planned payment', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned()],
        planned_entries: [
          {
            id: occurrenceId(ID_KEY, FEBRUARY, 'entry'),
            plannedId: PLANNED,
            plannedDate: FEBRUARY,
            opTime: JANUARY,
            deleted: false,
          },
        ],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'planned')[0]!.idKey as Uint8Array
    expect(contentRows(copies, 'planned_entries')[0]!.id).toBe(
      occurrenceId(copiedKey, FEBRUARY, 'entry'),
    )
  })

  it('derives the occurrence of a one-time planned payment', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned({ recurrenceRule: null })],
        records: [
          record({
            id: occurrenceId(ID_KEY, JANUARY, 'records'),
            plannedId: PLANNED,
          }),
        ],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'planned')[0]!.idKey as Uint8Array
    expect(contentRows(copies, 'records')[0]!.id).toBe(
      occurrenceId(copiedKey, JANUARY, 'records'),
    )
  })

  it('gives a record that is not an occurrence of its planned payment an identifier of its own', () => {
    const loose = uuid(50)
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned()],
        records: [record({ id: loose, plannedId: PLANNED })],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'planned')[0]!.idKey as Uint8Array
    const copied = contentRows(copies, 'records')[0]!.id as string
    expect(copied).not.toBe(loose)
    expect(copied).not.toBe(occurrenceId(copiedKey, JANUARY, 'records'))
  })

  it('leaves out a row whose required reference was left out, and everything under it', () => {
    const copies = remapWallet(
      contentsOf({
        categories: [category()],
        labels: [
          {
            id: LABEL,
            walletId: WALLET,
            name: 'Holiday',
            color: '#fff',
            opTime: JANUARY,
            deleted: false,
          },
        ],
        records: [record()],
        record_labels: [
          {
            id: uuid(60),
            recordId: uuid(99),
            labelId: LABEL,
            opTime: JANUARY,
            deleted: false,
          },
        ],
      }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'records')).toEqual([])
    expect(contentRows(copies, 'record_labels')).toEqual([])
    expect(contentRows(copies, 'labels')).toHaveLength(1)
  })
})
