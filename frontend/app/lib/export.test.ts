import { DateTime } from 'luxon'
import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  contentRows,
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { defaultCategoryId, TRANSFERS } from './categories'
import {
  exportFileName,
  selectForExport,
  selectWholeWallet,
  walletCsvFile,
} from './export'
import { buildWalletExport } from './import/one.naito.wallet'
import { detectImport } from './import/registry'
import { analyseSheet, readRows, readSheets } from './import/sheet'
import { defaultRecordFilter, OUTSIDE, type RecordFilter } from './recordFilter'
import { occurrenceId } from './recurrence'
import { ALL_TIME, CUSTOM, spanRange, type Range } from './spans'
import { writeWallet } from './wallet'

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

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

// the dismissed occurrence of the fixture's planned payment. Also the start of its schedule
const DISMISSED_DATE = new Date('2026-01-10T00:00:00.000Z')

const WALLET = uuid(1)
// wallet an export is imported into
const COPY = { id: uuid(2), idKey: new Uint8Array(32).fill(2) }
const ACCOUNT = uuid(3)
const OTHER_ACCOUNT = uuid(4)
const FOOD = uuid(5)
const GROCERIES = uuid(6)
const TRANSFERS_CATEGORY = uuid(7)
const LABEL = uuid(8)
const PLANNED_LABEL = uuid(9)
const DEBT = uuid(10)
const PLANNED = uuid(11)
const PLANNED_KEY = new Uint8Array(32).fill(11)
const RECORD = uuid(12)
const LATE_RECORD = uuid(13)
const ROOMMATE = uuid(14)

const JANUARY = new Date('2026-01-01T00:00:00.000Z')
const FEBRUARY = new Date('2026-02-01T00:00:00.000Z')

/**
 * January 2026. Holds the fixture's record and planned payment
 */
const IN_SPAN: Range = { from: JANUARY, to: FEBRUARY }

/**
 * A span a year before every row of the fixture
 */
const OUT_OF_SPAN: Range = {
  from: new Date('2025-01-01T00:00:00.000Z'),
  to: new Date('2025-02-01T00:00:00.000Z'),
}

const WALLET_ROW: schema.Wallet = {
  id: WALLET,
  name: 'Household',
  currency: 'CHF',
  rate: '1',
  decimals: 2,
  idKey: new Uint8Array(32).fill(1),
  created: JANUARY,
  opTime: JANUARY,
  deleted: false,
}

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

function idsOf(
  selection: Map<ClientSyncTable, Row[]>,
  name: SyncTableName,
): string[] {
  return contentRows(selection, name).map((row) => row.id as string)
}

// one account and category have a record
// the planned payment is the only row referencing the other account, the debt and one label
function fixture(): Map<ClientSyncTable, Row[]> {
  const sync = { opTime: JANUARY, deleted: false }
  return contentsOf({
    accounts: [
      {
        id: ACCOUNT,
        walletId: WALLET,
        name: 'Cash',
        color: '#fff',
        currency: 'CHF',
        created: JANUARY,
        ...sync,
      },
      {
        id: OTHER_ACCOUNT,
        walletId: WALLET,
        name: 'Savings',
        color: '#eee',
        currency: 'CHF',
        created: JANUARY,
        ...sync,
      },
    ],
    categories: [
      {
        id: FOOD,
        walletId: WALLET,
        categoryId: null,
        name: 'Food',
        color: '#fff',
        icon: 'x',
        key: null,
        ...sync,
      },
      {
        id: GROCERIES,
        walletId: WALLET,
        categoryId: FOOD,
        name: 'Groceries',
        color: '#fff',
        icon: 'x',
        key: null,
        ...sync,
      },
      {
        id: TRANSFERS_CATEGORY,
        walletId: WALLET,
        categoryId: null,
        name: 'Transfers',
        color: '#fff',
        icon: 'x',
        key: TRANSFERS,
        ...sync,
      },
    ],
    labels: [
      {
        id: LABEL,
        walletId: WALLET,
        name: 'Holiday',
        color: '#fff',
        created: JANUARY,
        ...sync,
      },
      {
        id: PLANNED_LABEL,
        walletId: WALLET,
        name: 'Rent',
        color: '#fff',
        created: JANUARY,
        ...sync,
      },
    ],
    debts: [
      {
        id: DEBT,
        walletId: WALLET,
        payee: 'Alice',
        description: null,
        closed: false,
        created: JANUARY,
        ...sync,
      },
    ],
    planned: [
      {
        id: PLANNED,
        accountId: OTHER_ACCOUNT,
        toAccountId: null,
        categoryId: GROCERIES,
        debtId: DEBT,
        value: '-40.000000000000000000',
        payee: null,
        description: 'Weekly shop',
        startDate: DISMISSED_DATE,
        recurrenceRule: 'FREQ=MONTHLY',
        timezone: 'UTC',
        autoValidate: false,
        idKey: PLANNED_KEY,
        created: JANUARY,
        ...sync,
      },
    ],
    planned_labels: [
      { id: uuid(20), plannedId: PLANNED, labelId: PLANNED_LABEL, ...sync },
    ],
    planned_entries: [
      {
        id: occurrenceId(PLANNED_KEY, DISMISSED_DATE, 'entry'),
        plannedId: PLANNED,
        plannedDate: DISMISSED_DATE,
        ...sync,
      },
    ],
    records: [
      {
        id: RECORD,
        accountId: ACCOUNT,
        categoryId: GROCERIES,
        debtId: null,
        transferId: null,
        plannedId: null,
        value: '-12.340000000000000000',
        payee: 'Shop',
        description: null,
        datetime: new Date('2026-01-15T00:00:00.000Z'),
        created: JANUARY,
        ...sync,
      },
      {
        id: LATE_RECORD,
        accountId: OTHER_ACCOUNT,
        categoryId: FOOD,
        debtId: null,
        transferId: null,
        plannedId: null,
        value: '-99.000000000000000000',
        payee: null,
        description: null,
        datetime: new Date('2026-03-15T00:00:00.000Z'),
        created: JANUARY,
        ...sync,
      },
    ],
    record_labels: [
      { id: uuid(22), recordId: RECORD, labelId: LABEL, ...sync },
    ],
  })
}

function filterOf(over: Partial<RecordFilter> = {}): RecordFilter {
  return { ...defaultRecordFilter(), ...over }
}

describe('selectForExport', () => {
  it('keeps only the records the span covers', () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    expect(idsOf(selection, 'records')).toEqual([RECORD])
  })

  it('keeps only the records the chosen accounts hold', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ accountIds: [OTHER_ACCOUNT] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'records')).toEqual([])
  })

  it('keeps a record filed under a category below the chosen one', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ categoryIds: [FOOD] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'records')).toEqual([RECORD])
  })

  it('keeps only the records carrying one of the chosen labels', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ labelIds: [PLANNED_LABEL] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'records')).toEqual([])
  })

  it('keeps the ancestors of a category it exports', () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    expect(idsOf(selection, 'categories')).toContain(FOOD)
  })

  it('keeps the protected categories whatever the filter', () => {
    const selection = selectForExport(fixture(), filterOf(), OUT_OF_SPAN)
    expect(idsOf(selection, 'categories')).toEqual([TRANSFERS_CATEGORY])
  })

  it('keeps a planned payment with an occurrence in the span, even without a record', () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    expect(idsOf(selection, 'planned')).toEqual([PLANNED])
  })

  it('leaves out a planned payment whose occurrences all fall outside the span', () => {
    const selection = selectForExport(fixture(), filterOf(), OUT_OF_SPAN)
    expect(idsOf(selection, 'planned')).toEqual([])
  })

  it('leaves out a planned payment the chosen accounts do not hold', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ accountIds: [ACCOUNT] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'planned')).toEqual([])
  })

  it('keeps the transfers with the outside, and only them, when the Outside account is chosen', () => {
    const contents = fixture()
    const records = contentRows(contents, 'records')
    records[0] = { ...records[0]!, categoryId: TRANSFERS_CATEGORY }
    const planned = contentRows(contents, 'planned')
    planned[0] = { ...planned[0]!, categoryId: TRANSFERS_CATEGORY }
    const between = { ...planned[0]!, id: uuid(30), toAccountId: ACCOUNT }
    planned.push(between)

    const selection = selectForExport(
      contents,
      filterOf({ accountIds: [OUTSIDE] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'records')).toEqual([RECORD])
    expect(idsOf(selection, 'planned')).toEqual([PLANNED])
  })

  it('keeps an account, debt and label that only a planned payment references', () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    expect(idsOf(selection, 'accounts')).toContain(OTHER_ACCOUNT)
    expect(idsOf(selection, 'debts')).toEqual([DEBT])
    expect(idsOf(selection, 'labels')).toContain(PLANNED_LABEL)
  })

  it('leaves out an account, debt and label that no exported row references', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ accountIds: [ACCOUNT] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'accounts')).toEqual([ACCOUNT])
    expect(idsOf(selection, 'debts')).toEqual([])
    expect(idsOf(selection, 'labels')).toEqual([LABEL])
  })

  it('keeps a record label only when it exports both the record and the label', () => {
    const selection = selectForExport(
      fixture(),
      filterOf({ accountIds: [ACCOUNT] }),
      IN_SPAN,
    )
    expect(idsOf(selection, 'record_labels')).toHaveLength(1)
    expect(idsOf(selection, 'planned_labels')).toEqual([])
  })

  it('keeps the dismissed occurrences of a planned payment it exports', () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    expect(idsOf(selection, 'planned_entries')).toHaveLength(1)
  })
})

describe('selectWholeWallet', () => {
  it('keeps every row of the wallet', () => {
    const selection = selectWholeWallet(fixture())

    expect(idsOf(selection, 'records').sort()).toEqual(
      [RECORD, LATE_RECORD].sort(),
    )
    expect(idsOf(selection, 'accounts').sort()).toEqual(
      [ACCOUNT, OTHER_ACCOUNT].sort(),
    )
    expect(idsOf(selection, 'categories').sort()).toEqual(
      [FOOD, GROCERIES, TRANSFERS_CATEGORY].sort(),
    )
    expect(idsOf(selection, 'labels').sort()).toEqual(
      [LABEL, PLANNED_LABEL].sort(),
    )
    expect(idsOf(selection, 'debts')).toEqual([DEBT])
    expect(idsOf(selection, 'planned')).toEqual([PLANNED])
  })

  it('keeps an account, category and label that no record references', () => {
    const bare = contentsOf({
      accounts: contentRows(fixture(), 'accounts'),
      categories: contentRows(fixture(), 'categories'),
      labels: contentRows(fixture(), 'labels'),
      debts: contentRows(fixture(), 'debts'),
    })

    const selection = selectWholeWallet(bare)

    expect(idsOf(selection, 'accounts')).toHaveLength(2)
    expect(idsOf(selection, 'categories')).toHaveLength(3)
    expect(idsOf(selection, 'labels')).toHaveLength(2)
    expect(idsOf(selection, 'debts')).toEqual([DEBT])
  })
})

describe('the all-time span', () => {
  it('covers every record of the wallet, however it is dated', () => {
    const range = spanRange({ type: 'all' }, 0, 0)

    const selection = selectForExport(fixture(), filterOf(), range)

    expect(idsOf(selection, 'records').sort()).toEqual(
      [RECORD, LATE_RECORD].sort(),
    )
  })
})

describe('an export file', () => {
  it('leaves out every table without rows', () => {
    const selection = selectForExport(fixture(), filterOf(), OUT_OF_SPAN)

    const written = buildWalletExport(WALLET_ROW, selection, new Date())

    expect(Object.keys(written.data.contents)).toEqual(['categories'])
  })

  it('leaves the wallet id off every row', () => {
    const selection = selectWholeWallet(fixture())

    const written = buildWalletExport(WALLET_ROW, selection, new Date())

    expect(written.data.wallet.id).toBe(WALLET)
    for (const rows of Object.values(written.data.contents)) {
      for (const row of rows) {
        expect(row).not.toHaveProperty('walletId')
      }
    }
  })
})

describe('exportFileName', () => {
  // the day in the device's time zone, not UTC
  const DAY = DateTime.fromJSDate(JANUARY).toISODate()

  it('names the file after the wallet and the day it was written', () => {
    expect(exportFileName('Household budget', JANUARY, 'json')).toBe(
      `household-budget-${DAY}.one.naito.wallet.json`,
    )
  })

  it('falls back to a generic name when the wallet name has no usable characters', () => {
    expect(exportFileName('???', JANUARY, 'json')).toBe(
      `wallet-${DAY}.one.naito.wallet.json`,
    )
  })

  it('names a CSV file with the csv extension only', () => {
    expect(exportFileName('Household budget', JANUARY, 'csv')).toBe(
      `household-budget-${DAY}.csv`,
    )
  })

  it('names a filtered export after the days of its span', () => {
    const filter = {
      ...defaultRecordFilter(),
      spanIndex: CUSTOM,
      from: '2026-01-01',
      to: '2026-03-31',
    }

    expect(exportFileName('Household budget', JANUARY, 'csv', filter)).toBe(
      'household-budget-2026-01-01-to-2026-03-31.csv',
    )
  })

  it('marks a filtered export of all time, so it never takes the name of a full backup', () => {
    const filter = { ...defaultRecordFilter(), spanIndex: ALL_TIME }

    expect(exportFileName('Household budget', JANUARY, 'json', filter)).toBe(
      `household-budget-filtered-${DAY}.one.naito.wallet.json`,
    )
  })
})

/**
 * Stands in for the app's translation. The fixture's categories aren't defaults, so it is never called for them
 */
const untranslated = (key: string) => key

/**
 * Write `contents` as CSV, then read the file back the way the spreadsheet importer does
 */
async function csvReadBack(contents: Map<ClientSyncTable, Row[]>) {
  const file = walletCsvFile(
    WALLET_ROW,
    selectWholeWallet(contents),
    untranslated,
  )
  const [sheet] = await readSheets(
    new TextEncoder().encode(file.text),
    file.name,
  )
  const layout = analyseSheet(sheet!)
  return readRows(sheet!, {
    ...layout,
    dateOrder: layout.dateOrder!,
    decimal: layout.decimal!,
    cleanText: false,
  })
}

/**
 * The fixture, with `fields` changed on its record and a second label on it
 */
function withRecord(fields: Partial<schema.Record>) {
  const contents = fixture()
  const records = contentRows(contents, 'records')
  records[0] = { ...records[0]!, ...fields }
  contentRows(contents, 'record_labels').push({
    id: uuid(23),
    recordId: RECORD,
    labelId: PLANNED_LABEL,
    opTime: JANUARY,
    deleted: false,
  })
  return contents
}

describe('a wallet exported as CSV', () => {
  it('reads back as a spreadsheet with every column found by its header', async () => {
    const datetime = new Date('2026-01-15T10:20:30.000Z')
    const rows = await csvReadBack(
      withRecord({ datetime, payee: 'Shop', description: 'Weekly' }),
    )
    expect(rows[0]).toMatchObject({
      datetime,
      value: '-12.34',
      currency: 'CHF',
      account: 'Cash',
      category: 'Groceries',
      labels: ['Holiday', 'Rent'],
      payee: 'Shop',
      description: 'Weekly',
    })
  })

  it('holds one row per record, by date, and nothing of the planned payments', async () => {
    const rows = await csvReadBack(fixture())
    expect(rows.map((row) => row.value)).toEqual(['-12.34', '-99'])
  })

  it('keeps quotes, commas and line breaks inside a text', async () => {
    const description = 'Said "hi", then\nleft'
    const rows = await csvReadBack(withRecord({ description }))
    expect(rows[0]!.description).toBe(description)
  })

  it('writes a text that would start a spreadsheet formula as plain text, and reads it back unchanged', async () => {
    const contents = withRecord({ payee: '=1+1', description: "'-note" })
    const file = walletCsvFile(
      WALLET_ROW,
      selectWholeWallet(contents),
      untranslated,
    )
    expect(file.text).toContain("'=1+1")
    const rows = await csvReadBack(contents)
    expect(rows[0]).toMatchObject({ payee: '=1+1', description: "'-note" })
  })

  it('names a category that kept its default name in the user’s language, and a renamed one as the user named it', () => {
    const contents = fixture()
    const kept = defaultCategoryId(WALLET_ROW.idKey, 'Food, drinks/Groceries')
    const renamed = defaultCategoryId(
      WALLET_ROW.idKey,
      'Food, drinks/Restaurant, fast-food',
    )
    const categories = contentRows(contents, 'categories')
    const food = categories.find((category) => category.id === FOOD)!
    categories.push(
      { ...food, id: kept, name: 'Groceries' },
      { ...food, id: renamed, name: 'Canteen' },
    )
    const [first, second] = contentRows(contents, 'records')
    first!.categoryId = kept
    second!.categoryId = renamed

    const french = (key: string) =>
      key === 'categories.personal.groceries' ? 'Épicerie' : key
    const file = walletCsvFile(WALLET_ROW, selectWholeWallet(contents), french)

    expect(file.text).toContain('Épicerie')
    expect(file.text).toContain('Canteen')
  })
})

describe('a wallet exported and imported again', () => {
  it('holds the records of the span, under the new wallet', async () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    const text = JSON.stringify(
      buildWalletExport(WALLET_ROW, selection, new Date()),
    )
    const detection = detectImport(text)
    const input = {
      name: detection.wallet.name!,
      currency: detection.wallet.currency!,
      decimals: detection.wallet.decimals ?? 2,
    }
    await db.transaction((tx) =>
      writeWallet(tx, COPY, input, {
        contents: detection.build(COPY, input.currency),
        template: detection.template ?? undefined,
      }),
    )

    const accounts = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.walletId, COPY.id))
    const records = await db.select().from(schema.records)
    expect(accounts.map((account) => account.name).sort()).toEqual([
      'Cash',
      'Savings',
    ])
    expect(records).toHaveLength(1)
    expect(records[0]!.value).toBe('-12.340000000000000000')
    expect(records[0]!.datetime).toEqual(new Date('2026-01-15T00:00:00.000Z'))
    expect(records[0]!.accountId).toBe(
      accounts.find((account) => account.name === 'Cash')!.id,
    )
    expect(records[0]!.id).not.toBe(RECORD)
  })

  it('keeps the wallet name and currency', async () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    const text = JSON.stringify(
      buildWalletExport(WALLET_ROW, selection, new Date()),
    )
    const detection = detectImport(text)
    const input = {
      name: detection.wallet.name!,
      currency: detection.wallet.currency!,
      decimals: detection.wallet.decimals ?? 2,
    }
    await db.transaction((tx) =>
      writeWallet(tx, COPY, input, {
        contents: detection.build(COPY, input.currency),
        template: detection.template ?? undefined,
      }),
    )
    const [wallet] = await db
      .select()
      .from(schema.wallets)
      .where(eq(schema.wallets.id, COPY.id))
    expect(wallet!.name).toBe('Household')
    expect(wallet!.currency).toBe('CHF')
  })

  it('holds the debt shares of a planned payment, on the copied debts', async () => {
    const contents = fixture()
    const sync = { opTime: JANUARY, deleted: false }
    contents.set(syncTables.debts, [
      ...contentRows(contents, 'debts'),
      {
        id: ROOMMATE,
        walletId: WALLET,
        payee: 'Roommate',
        description: null,
        closed: false,
        created: JANUARY,
        ...sync,
      },
    ])
    contents.set(syncTables.planned_shares, [
      {
        id: uuid(30),
        plannedId: PLANNED,
        debtId: ROOMMATE,
        value: '-10.000000000000000000',
        ...sync,
      },
    ])
    const selection = selectForExport(contents, filterOf(), IN_SPAN)
    const detection = detectImport(
      JSON.stringify(buildWalletExport(WALLET_ROW, selection, new Date())),
    )
    await db.transaction((tx) =>
      writeWallet(
        tx,
        COPY,
        { name: 'Copy', currency: 'CHF', decimals: 2 },
        {
          contents: detection.build(COPY, 'CHF'),
          template: detection.template ?? undefined,
        },
      ),
    )

    const [planned] = await db.select().from(schema.planned)
    const [roommate] = await db
      .select()
      .from(schema.debts)
      .where(eq(schema.debts.payee, 'Roommate'))
    const shares = await db.select().from(schema.plannedShares)
    expect(shares).toEqual([
      expect.objectContaining({
        plannedId: planned!.id,
        debtId: roommate!.id,
        value: '-10.000000000000000000',
      }),
    ])
  })

  it('holds the planned payment with its label, its debt and the occurrence that was dismissed', async () => {
    const selection = selectForExport(fixture(), filterOf(), IN_SPAN)
    const text = JSON.stringify(
      buildWalletExport(WALLET_ROW, selection, new Date()),
    )
    const detection = detectImport(text)
    await db.transaction((tx) =>
      writeWallet(
        tx,
        COPY,
        { name: 'Copy', currency: 'CHF', decimals: 2 },
        {
          contents: detection.build(COPY, 'CHF'),
          template: detection.template ?? undefined,
        },
      ),
    )

    const [planned] = await db.select().from(schema.planned)
    const [debt] = await db.select().from(schema.debts)
    const [link] = await db.select().from(schema.plannedLabels)
    const [entry] = await db.select().from(schema.plannedEntries)
    const labels = await db.select().from(schema.labels)
    expect(planned).toMatchObject({
      description: 'Weekly shop',
      value: '-40.000000000000000000',
      recurrenceRule: 'FREQ=MONTHLY',
      timezone: 'UTC',
      startDate: DISMISSED_DATE,
      debtId: debt!.id,
    })
    expect(planned!.id).not.toBe(PLANNED)
    expect(debt).toMatchObject({ payee: 'Alice', closed: false })
    expect(link!.plannedId).toBe(planned!.id)
    expect(labels.map((label) => label.name).sort()).toEqual([
      'Holiday',
      'Rent',
    ])
    expect(link!.labelId).toBe(labels.find((l) => l.name === 'Rent')!.id)
    // the dismissal must point at the copied payment, or the occurrence would show as waiting again
    expect(entry).toMatchObject({
      id: occurrenceId(planned!.idKey, DISMISSED_DATE, 'entry'),
      plannedId: planned!.id,
      plannedDate: DISMISSED_DATE,
    })
  })
})
