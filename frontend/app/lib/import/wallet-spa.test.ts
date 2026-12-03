import { Duration, Settings } from 'luxon'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  contentRows,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { defaultCategoryId } from '../categories'
import { occurrenceId } from '../recurrence'
import { nameColor } from '~/utils'
import { detectImport } from './registry'
import { shareDecimals } from './rows'
import { ImportError } from './types'

const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(1),
}

const SPA_WALLET = 'W-PERSONAL'
const ACCOUNT = 'A-CASH'
const OTHER_ACCOUNT = 'A-SAVINGS'
const GROCERIES = 'C-GROCERIES'
const FOOD = 'C-FOOD'
const INCOME = 'C-INCOME'
const LABEL = 'L-HOLIDAY'
const PLANNED = 'P-RENT'
const DEBT = 'D-ALICE'

// noon in Zurich, in summer then in winter
const JULY = Date.parse('2021-07-15T10:00:00.000Z')
const AUGUST = Date.parse('2021-08-15T10:00:00.000Z')
const SEPTEMBER = Date.parse('2021-09-15T10:00:00.000Z')
const NOVEMBER = Date.parse('2021-11-15T11:00:00.000Z')

/**
 * Document of the wallet-spa database
 *
 * With `rev` above 1, the file also holds older revisions with a stale name
 */
interface SpaDoc {
  type: string
  id: string
  data?: Record<string, unknown>
  rev?: number
  deleted?: boolean
}

function walletDoc(): SpaDoc {
  return {
    type: 'wallet',
    id: SPA_WALLET,
    data: { name: 'Personnal', createdAt: JULY, updatedAt: JULY },
  }
}

function account(id: string, over: Record<string, unknown> = {}): SpaDoc {
  return {
    type: 'account',
    id,
    data: {
      walletId: SPA_WALLET,
      name: 'Cash',
      color: '#aabbcc',
      balance: 0,
      startBalance: 0,
      startBalanceDate: JULY,
      currency: 'CHF',
      createdAt: JULY,
      updatedAt: JULY,
      ...over,
    },
  }
}

function category(
  id: string,
  name: string,
  parent?: string,
  over: Record<string, unknown> = {},
): SpaDoc {
  return {
    type: 'category',
    id,
    data: {
      walletId: SPA_WALLET,
      categoryId: parent,
      name,
      color: '#bf1e4e',
      icon: 'restaurant',
      ...over,
    },
  }
}

function record(id: string, over: Record<string, unknown> = {}): SpaDoc {
  return {
    type: 'record',
    id,
    data: {
      accountId: ACCOUNT,
      categoryId: GROCERIES,
      labelIds: [],
      debtId: null,
      transferId: null,
      plannedId: null,
      value: -12.34,
      payee: null,
      description: null,
      datetime: JULY,
      createdAt: JULY,
      updatedAt: JULY,
      ...over,
    },
  }
}

function planned(over: Record<string, unknown> = {}): SpaDoc {
  return {
    type: 'planned',
    id: PLANNED,
    data: {
      accountId: ACCOUNT,
      categoryId: GROCERIES,
      labelIds: [LABEL],
      name: 'Rent',
      value: 1500,
      payee: null,
      description: 'landlord',
      startDate: JULY,
      recurrenceRule: 'FREQ=MONTHLY;WKST=MO',
      entries: [],
      createdAt: JULY,
      updatedAt: JULY,
      ...over,
    },
  }
}

function entry(plannedDate: number, approved = true) {
  return { approved, dismissed: !approved, plannedDate }
}

/**
 * A dexie export of a wallet-spa database holding `base` and `docs`
 *
 * `base` defaults to a wallet, three categories, a label and an account
 */
function file(docs: SpaDoc[] = [], base?: SpaDoc[]): string {
  const all = [
    ...(base ?? [
      walletDoc(),
      category(FOOD, 'Food, drinks'),
      category(GROCERIES, 'Groceries', FOOD),
      category(INCOME, 'Income'),
      {
        type: 'label',
        id: LABEL,
        data: { walletId: SPA_WALLET, name: 'Holiday', color: '#112233' },
      },
      account(ACCOUNT),
    ]),
    ...docs,
  ]
  const sequence: [number, Record<string, unknown>][] = []
  const metadata: Record<string, unknown>[] = []
  for (const doc of all) {
    const id = `${doc.type}_2_${doc.id}`
    const last = doc.rev ?? 1
    for (let rev = 1; rev <= last; rev++) {
      const current = rev === last
      const body: Record<string, unknown> =
        current && doc.deleted
          ? { _deleted: true }
          : { data: current ? doc.data : { ...doc.data, name: 'stale' } }
      sequence.push([
        sequence.length + 1,
        { ...body, _doc_id_rev: `${id}::${rev}-abc` },
      ])
    }
    metadata.push({
      id,
      winningRev: `${last}-abc`,
      deletedOrLocal: doc.deleted ? '1' : '0',
      seq: sequence.length,
    })
  }
  return JSON.stringify({
    formatName: 'dexie',
    formatVersion: 1,
    data: {
      databaseName: '_pouch_wallet',
      databaseVersion: 0.5,
      tables: [],
      data: [
        { tableName: 'by-sequence', inbound: false, rows: sequence },
        { tableName: 'document-store', inbound: true, rows: metadata },
      ],
    },
  })
}

function contentsOf(text: string): Map<ClientSyncTable, Row[]> {
  return detectImport(text).build(WALLET, 'EUR')
}

function oneOf(text: string, name: SyncTableName): Row {
  const rows = contentRows(contentsOf(text), name)
  expect(rows).toHaveLength(1)
  return rows[0]!
}

function adjustmentsOf(text: string): Row[] {
  return contentRows(contentsOf(text), 'records').filter(
    (row) => row.categoryId === defaultCategoryId(WALLET.idKey, 'Adjustments'),
  )
}

// wallet-spa computed occurrences in the zone of its only user's browser
beforeEach(() => {
  Settings.defaultZone = 'Europe/Zurich'
})

afterEach(() => {
  Settings.defaultZone = 'system'
})

describe('the wallet-spa format', () => {
  it('recognises a dexie export of a wallet-spa database, and proposes the name of its wallet', () => {
    const detection = detectImport(file([record('R-SHOP')]))
    expect(detection.formatName).toBe('wallet-spa')
    expect(detection.formatVersion).toBe(null)
    expect(detection.recordCount).toBe(1)
    expect(detection.wallet).toEqual({
      name: 'Personnal',
      currency: null,
      rate: null,
      decimals: null,
    })
    expect(detection.seedDefaults).toBe(true)
  })

  it('does not recognise a dexie export of another database', () => {
    let reason = 'accepted'
    try {
      detectImport(file([], [category(FOOD, 'Food, drinks')]))
    } catch (error) {
      reason = error instanceof ImportError ? error.reason : `threw ${error}`
    }
    expect(reason).toBe('unsupported')
  })

  it('reads only the latest revision of a document', () => {
    const text = file([], [walletDoc(), { ...account(ACCOUNT), rev: 3 }])
    expect(oneOf(text, 'accounts').name).toBe('Cash')
  })

  it('leaves out a document wallet-spa deleted', () => {
    const text = file([{ ...record('R-GONE'), rev: 2, deleted: true }])
    expect(detectImport(text).recordCount).toBe(0)
    expect(adjustmentsOf(text)).toEqual([])
    expect(contentRows(contentsOf(text), 'records')).toEqual([])
  })
})

describe('a wallet-spa account', () => {
  it('stores any CSS colour of the file as #rrggbb', () => {
    const text = file([], [walletDoc(), account(ACCOUNT, { color: 'teal' })])
    expect(oneOf(text, 'accounts').color).toBe('#008080')
  })

  it("takes the colour of its name when we can't read the file's colour", () => {
    const text = file([], [walletDoc(), account(ACCOUNT, { color: 'url(x)' })])
    expect(oneOf(text, 'accounts').color).toBe(nameColor('Cash'))
  })

  it('keeps its name, colour, currency and creation date', () => {
    const row = oneOf(file(), 'accounts')
    expect(row.name).toBe('Cash')
    expect(row.color).toBe('#aabbcc')
    expect(row.currency).toBe('CHF')
    expect(row.created).toEqual(new Date(JULY))
    expect(row.walletId).toBe(WALLET.id)
  })

  it('keeps its own currency, known or not', () => {
    const text = file([], [walletDoc(), account(ACCOUNT, { currency: 'USDT' })])
    expect(oneOf(text, 'accounts').currency).toBe('USDT')
  })

  it('uses the wallet currency when it has none', () => {
    const text = file([], [walletDoc(), account(ACCOUNT, { currency: '' })])
    expect(oneOf(text, 'accounts').currency).toBe('EUR')
  })

  it('shows every decimal its records have, or the decimals of the main currency', () => {
    const contents = contentsOf(
      file([
        account(OTHER_ACCOUNT, { currency: 'USDT' }),
        record('R-USDT', { accountId: OTHER_ACCOUNT, value: -0.12345678 }),
        record('R-CHF', { value: -0.125 }),
      ]),
    )

    shareDecimals(contents, { currency: 'CHF', decimals: 2 })

    expect(
      contentRows(contents, 'accounts').map(({ currency, decimals }) => ({
        currency,
        decimals,
      })),
    ).toEqual([
      { currency: 'CHF', decimals: 2 },
      { currency: 'USDT', decimals: 8 },
    ])
    expect(contentRows(contents, 'records').map((row) => row.value)).toContain(
      '-0.12345678',
    )
  })

  it('books its start balance as an adjustment on its start balance date', () => {
    const text = file(
      [],
      [
        walletDoc(),
        account(ACCOUNT, { startBalance: 648.75, startBalanceDate: AUGUST }),
      ],
    )
    const [adjustment] = adjustmentsOf(text)
    expect(adjustment!.value).toBe('648.75')
    expect(adjustment!.datetime).toEqual(new Date(AUGUST))
  })

  it('books no adjustment for a start balance of zero', () => {
    expect(adjustmentsOf(file())).toEqual([])
  })
})

describe('a wallet-spa record', () => {
  it('keeps its amount, payee, description, date and labels', () => {
    const text = file([
      record('R-SHOP', {
        payee: 'Shop',
        description: 'weekly',
        labelIds: [LABEL],
      }),
    ])
    const contents = contentsOf(text)
    const row = contentRows(contents, 'records')[0]!
    expect(row.value).toBe('-12.34')
    expect(row.payee).toBe('Shop')
    expect(row.description).toBe('weekly')
    expect(row.datetime).toEqual(new Date(JULY))
    const [link] = contentRows(contents, 'record_labels')
    expect(link!.recordId).toBe(row.id)
    expect(link!.labelId).toBe(contentRows(contents, 'labels')[0]!.id)
  })

  it('is filed under the default category at the same path', () => {
    expect(oneOf(file([record('R-SHOP')]), 'records').categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries'),
    )
  })

  it('is filed under Others where this app has no category at its path', () => {
    const text = file([
      category('C-CUSTOM', 'Mine', FOOD),
      record('R-SHOP', { categoryId: 'C-CUSTOM' }),
    ])
    expect(oneOf(text, 'records').categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Others'),
    )
  })

  it('of a debt is filed under debts paid or debts received by its sign', () => {
    const text = file([
      {
        type: 'debt',
        id: DEBT,
        data: {
          walletId: SPA_WALLET,
          balance: 0,
          payee: 'Alice',
          description: 'lunch',
          closed: true,
          createdAt: JULY,
        },
      },
      record('R-LENT', { debtId: DEBT, value: -20 }),
      record('R-REPAID', { debtId: DEBT, value: 20 }),
    ])
    const contents = contentsOf(text)
    const debt = contentRows(contents, 'debts')[0]!
    expect(debt.payee).toBe('Alice')
    expect(debt.description).toBe('lunch')
    expect(debt.closed).toBe(true)
    const [lent, repaid] = contentRows(contents, 'records')
    expect(lent!.debtId).toBe(debt.id)
    expect(lent!.categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Financial expenses/Loan, interests'),
    )
    expect(repaid!.categoryId).toBe(
      defaultCategoryId(WALLET.idKey, 'Income/Lending, renting'),
    )
  })
})

describe('a wallet-spa transfer', () => {
  const accounts = [account(OTHER_ACCOUNT, { name: 'Savings' })]

  function bothHalves(text: string) {
    const records = contentRows(contentsOf(text), 'records')
    expect(records).toHaveLength(2)
    for (const row of records) {
      expect(row.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Transfers'))
      expect(row.plannedId).toBe(null)
    }
    expect(records[0]!.transferId).toBe(records[1]!.id)
    expect(records[1]!.transferId).toBe(records[0]!.id)
  }

  it('files both halves under the transfers category, each pointing at the other', () => {
    bothHalves(
      file([
        ...accounts,
        record('R-OUT', { transferId: 'R-IN' }),
        record('R-IN', {
          accountId: OTHER_ACCOUNT,
          value: 12.34,
          transferId: 'R-OUT',
        }),
      ]),
    )
  })

  // wallet-spa's own import stored the first half's id in the second half's plannedId
  it('pairs a second half that holds its counterpart in plannedId', () => {
    bothHalves(
      file([
        ...accounts,
        record('R-OUT', { transferId: 'R-IN' }),
        record('R-IN', {
          accountId: OTHER_ACCOUNT,
          value: 12.34,
          plannedId: 'R-OUT',
        }),
      ]),
    )
  })

  it('imports a half without its counterpart as an outside transfer', () => {
    const row = oneOf(
      file([record('R-OUT', { transferId: 'R-GONE' })]),
      'records',
    )
    expect(row.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Transfers'))
    expect(row.transferId).toBe(null)
  })

  it('imports a record or planned payment labelled Outside Tranfer as an outside transfer, and drops the label', () => {
    const text = file([
      {
        type: 'label',
        id: 'L-OUTSIDE',
        data: { walletId: SPA_WALLET, name: 'Outside Tranfer', color: '#000' },
      },
      record('R-SENT', { value: -50, labelIds: ['L-OUTSIDE', LABEL] }),
      record('R-RECEIVED', { value: 80, labelIds: ['L-OUTSIDE'] }),
      planned({ labelIds: ['L-OUTSIDE'] }),
    ])
    const contents = contentsOf(text)
    const transfers = defaultCategoryId(WALLET.idKey, 'Transfers')
    const [sent, received] = contentRows(contents, 'records')
    expect(sent).toMatchObject({
      categoryId: transfers,
      transferId: null,
      value: '-50',
    })
    expect(received).toMatchObject({
      categoryId: transfers,
      transferId: null,
      value: '80',
    })
    expect(oneOf(text, 'planned')).toMatchObject({
      categoryId: transfers,
      toAccountId: null,
    })
    const labels = contentRows(contents, 'labels')
    expect(labels.map((label) => label.name)).toEqual(['Holiday'])
    expect(contentRows(contents, 'record_labels')).toEqual([
      expect.objectContaining({ recordId: sent!.id, labelId: labels[0]!.id }),
    ])
    expect(contentRows(contents, 'planned_labels')).toEqual([])
  })
})

describe('a wallet-spa planned payment', () => {
  it('keeps its labels, and its schedule in the zone of this device and in the form the record form writes', () => {
    const contents = contentsOf(file([planned()]))
    const row = contentRows(contents, 'planned')[0]!
    expect(row.name).toBe('Rent')
    expect(row.description).toBe('landlord')
    expect(row.startDate).toEqual(new Date(JULY))
    expect(row.recurrenceRule).toBe('FREQ=MONTHLY')
    expect(row.timezone).toBe('Europe/Zurich')
    const [link] = contentRows(contents, 'planned_labels')
    expect(link!.plannedId).toBe(row.id)
  })

  it('takes the sign of its latest record', () => {
    const text = file([
      planned(),
      record('R-OLD', { plannedId: PLANNED, value: -1400, datetime: JULY }),
      record('R-NEW', { plannedId: PLANNED, value: 1500, datetime: AUGUST }),
    ])
    expect(oneOf(text, 'planned').value).toBe('1500')
  })

  it('without records is income under the Income category, and an expense elsewhere', () => {
    expect(oneOf(file([planned()]), 'planned').value).toBe('-1500')
    const income = file([planned({ categoryId: INCOME })])
    expect(oneOf(income, 'planned').value).toBe('1500')
  })

  it('keeps a dismissed occurrence', () => {
    const text = file([planned({ entries: [entry(AUGUST, false)] })])
    const contents = contentsOf(text)
    const row = contentRows(contents, 'planned')[0]!
    const [dismissed] = contentRows(contents, 'planned_entries')
    expect(dismissed!.id).toBe(
      occurrenceId(row.idKey as Uint8Array, new Date(AUGUST), 'entry'),
    )
    expect(dismissed!.plannedDate).toEqual(new Date(AUGUST))
  })

  it('drops an occurrence its schedule does not produce', () => {
    const text = file([
      planned({
        entries: [entry(Date.parse('2021-08-20T10:00:00.000Z'), false)],
      }),
    ])
    expect(contentRows(contentsOf(text), 'planned_entries')).toEqual([])
  })

  it('gives each validated occurrence the record nearest to it', () => {
    // the August occurrence has no record. its neighbours must still get the records nearest to them
    const text = file([
      planned({
        entries: [
          entry(JULY),
          entry(AUGUST),
          entry(SEPTEMBER),
          entry(NOVEMBER),
        ],
      }),
      record('R-JULY', {
        plannedId: PLANNED,
        datetime: JULY + Duration.fromObject({ days: 1 }).toMillis(),
      }),
      record('R-SEPTEMBER', {
        plannedId: PLANNED,
        datetime: SEPTEMBER - Duration.fromObject({ days: 1 }).toMillis(),
      }),
      record('R-NOVEMBER', { plannedId: PLANNED, datetime: NOVEMBER }),
    ])
    const contents = contentsOf(text)
    const copy = contentRows(contents, 'planned')[0]!
    const idKey = copy.idKey as Uint8Array
    const records = contentRows(contents, 'records')
    expect(records.map((row) => row.id)).toEqual([
      occurrenceId(idKey, new Date(JULY), 'records'),
      occurrenceId(idKey, new Date(SEPTEMBER), 'records'),
      occurrenceId(idKey, new Date(NOVEMBER), 'records'),
    ])
    for (const row of records) {
      expect(row.plannedId).toBe(copy.id)
    }
  })

  it('gives its own id to a record of a planned payment that matches no occurrence', () => {
    const text = file([
      planned(),
      record('R-EXTRA', { plannedId: PLANNED, datetime: AUGUST }),
    ])
    const contents = contentsOf(text)
    const copy = contentRows(contents, 'planned')[0]!
    const row = contentRows(contents, 'records')[0]!
    expect(row.plannedId).toBe(copy.id)
    expect(row.id).not.toBe(
      occurrenceId(copy.idKey as Uint8Array, new Date(AUGUST), 'records'),
    )
  })
})
