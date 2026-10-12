import { describe, expect, it } from 'vitest'
import {
  contentRows,
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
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

// the second occurrence of the monthly schedule every fixture here is on
const FEBRUARY = occurrencesFrom(JANUARY, 'FREQ=MONTHLY', 2, 'UTC')[1]!

describe('remapWallet', () => {
  it('gives every row an identifier of its own and points it at the copy of the wallet', () => {
    const copies = remapWallet(
      contentsOf({ accounts: [account()], categories: [category()] }),
      WALLET,
      COPY,
    )
    const [copiedAccount] = contentRows(copies, 'accounts')
    expect(copiedAccount!.id).not.toBe(ACCOUNT)
    expect(copiedAccount!.walletId).toBe(COPY)
    expect(copiedAccount!.name).toBe('Cash')
  })

  it('leaves the operation time off a copy, so the triggers stamp it as a new local write', () => {
    const copies = remapWallet(
      contentsOf({ accounts: [account()] }),
      WALLET,
      COPY,
    )
    expect(contentRows(copies, 'accounts')[0]).not.toHaveProperty('opTime')
  })

  it('points a reference at the copy of the row it named', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        records: [record()],
      }),
      WALLET,
      COPY,
    )
    expect(contentRows(copies, 'records')[0]!.accountId).toBe(
      contentRows(copies, 'accounts')[0]!.id,
    )
    expect(contentRows(copies, 'records')[0]!.categoryId).toBe(
      contentRows(copies, 'categories')[0]!.id,
    )
  })

  it("derives a validated occurrence's record from the copy of its planned payment", () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned()],
        records: [
          record({
            id: occurrenceId(PLANNED, FEBRUARY, 'records'),
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
        ],
      }),
      WALLET,
      COPY,
    )
    const copiedPlanned = contentRows(copies, 'planned')[0]!
    expect(contentRows(copies, 'records')[0]!.id).toBe(
      occurrenceId(copiedPlanned.id as string, FEBRUARY, 'records'),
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
            id: occurrenceId(PLANNED, FEBRUARY, 'records'),
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
          record({
            id: occurrenceId(PLANNED, FEBRUARY, 'records:in'),
            accountId: OTHER_ACCOUNT,
            plannedId: PLANNED,
            datetime: FEBRUARY,
          }),
        ],
      }),
      WALLET,
      COPY,
    )
    const copiedPlanned = contentRows(copies, 'planned')[0]!.id as string
    const ids = contentRows(copies, 'records').map((row) => row.id)
    expect(ids).toEqual([
      occurrenceId(copiedPlanned, FEBRUARY, 'records'),
      occurrenceId(copiedPlanned, FEBRUARY, 'records:in'),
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
            id: occurrenceId(PLANNED, FEBRUARY, 'entry'),
            plannedId: PLANNED,
            plannedDate: FEBRUARY,
            opTime: JANUARY,
            deleted: false,
          },
        ],
      }),
      WALLET,
      COPY,
    )
    const copiedPlanned = contentRows(copies, 'planned')[0]!.id as string
    expect(contentRows(copies, 'planned_entries')[0]!.id).toBe(
      occurrenceId(copiedPlanned, FEBRUARY, 'entry'),
    )
  })

  it("derives a one-time planned payment's occurrence, which no recurrence rule expands", () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        planned: [planned({ recurrenceRule: null })],
        records: [
          record({
            id: occurrenceId(PLANNED, JANUARY, 'records'),
            plannedId: PLANNED,
          }),
        ],
      }),
      WALLET,
      COPY,
    )
    const copiedPlanned = contentRows(copies, 'planned')[0]!.id as string
    expect(contentRows(copies, 'records')[0]!.id).toBe(
      occurrenceId(copiedPlanned, JANUARY, 'records'),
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
      WALLET,
      COPY,
    )
    const copiedPlanned = contentRows(copies, 'planned')[0]!.id as string
    const copied = contentRows(copies, 'records')[0]!.id as string
    expect(copied).not.toBe(loose)
    expect(copied).not.toBe(occurrenceId(copiedPlanned, JANUARY, 'records'))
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
      WALLET,
      COPY,
    )
    expect(contentRows(copies, 'records')).toEqual([])
    expect(contentRows(copies, 'record_labels')).toEqual([])
    expect(contentRows(copies, 'labels')).toHaveLength(1)
  })
})
