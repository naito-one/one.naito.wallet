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
import { renameCurrency } from './accounts'
import { budgetAmountId } from './budgets'
import { defaultCategoryId } from './categories'
import { occurrenceId, occurrencesFrom } from './recurrence'
import { remapWallet, updateWallet } from './wallet'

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
    value: '-100.000000000000000000',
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
    value: '-100.000000000000000000',
    payee: null,
    description: null,
    datetime: JANUARY,
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
    ...over,
  }
}

const BUDGET = uuid(8)

function budget(over: Partial<Row> = {}): Row {
  return {
    id: BUDGET,
    walletId: WALLET,
    categoryId: CATEGORY,
    name: null,
    income: false,
    recordValue: null,
    startDate: JANUARY,
    recurrenceRule: 'FREQ=MONTHLY',
    timezone: 'UTC',
    endDate: null,
    idKey: ID_KEY,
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

  it('drops the link to another wallet from a copied transfer, since no record points at the copy', () => {
    const copies = remapWallet(
      contentsOf({
        accounts: [account()],
        categories: [category()],
        records: [record({ peerId: uuid(97), peerWalletId: uuid(96) })],
      }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'records')[0]).toMatchObject({
      peerId: null,
      peerWalletId: null,
    })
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

  it("derives a budget's amount from the copy of its budget", () => {
    const copies = remapWallet(
      contentsOf({
        categories: [category()],
        budgets: [budget()],
        budget_amounts: [
          {
            id: budgetAmountId(ID_KEY, FEBRUARY),
            budgetId: BUDGET,
            from: FEBRUARY,
            value: '600.000000000000000000',
            opTime: JANUARY,
            deleted: false,
          },
        ],
      }),
      SOURCE,
      TARGET,
    )
    const copiedKey = contentRows(copies, 'budgets')[0]!.idKey as Uint8Array
    expect(copiedKey).not.toEqual(ID_KEY)
    expect(contentRows(copies, 'budget_amounts')[0]!.id).toBe(
      budgetAmountId(copiedKey, FEBRUARY),
    )
  })

  it('leaves out a budget whose category was left out, rather than make it count every record', () => {
    const copies = remapWallet(
      contentsOf({ budgets: [budget()] }),
      SOURCE,
      TARGET,
    )
    expect(contentRows(copies, 'budgets')).toEqual([])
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

describe('changing the main currency of a wallet', () => {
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

  async function wallet() {
    await db.insert(schema.wallets).values({
      id: WALLET,
      name: 'Wallet',
      currency: 'CHF',
      rate: '2',
      idKey: ID_KEY,
      created: JANUARY,
    })
    await db.insert(schema.accounts).values({
      id: ACCOUNT,
      walletId: WALLET,
      name: 'Euro',
      color: '#fff',
      currency: 'EUR',
      rate: '2.2',
      created: JANUARY,
    })
  }

  const rateOf = async <
    T extends typeof schema.wallets | typeof schema.accounts,
  >(
    table: T,
    id: string,
  ) =>
    Number(
      (
        await db
          .select({ rate: table.rate })
          .from(table as typeof schema.wallets)
          .where(eq(table.id, id))
      )[0]!.rate,
    )

  it('values the new main currency at the rate the user gave against the old one', async () => {
    await wallet()

    await db.transaction((tx) =>
      updateWallet(
        tx,
        WALLET,
        { name: 'Wallet', currency: 'USD', decimals: 2 },
        1.5,
      ),
    )

    expect(await rateOf(schema.wallets, WALLET)).toBe(3)
    expect(await rateOf(schema.accounts, ACCOUNT)).toBe(2.2)
  })

  it('values the accounts of the new main currency at one unit of it', async () => {
    await wallet()

    await db.transaction((tx) =>
      updateWallet(
        tx,
        WALLET,
        { name: 'Wallet', currency: 'EUR', decimals: 2 },
        1.2,
      ),
    )

    expect(await rateOf(schema.wallets, WALLET)).toBe(2.4)
    expect(await rateOf(schema.accounts, ACCOUNT)).toBe(2.4)
  })

  it('leaves every rate alone when the main currency stays', async () => {
    await wallet()

    await db.transaction((tx) =>
      updateWallet(
        tx,
        WALLET,
        { name: 'Renamed', currency: 'CHF', decimals: 2 },
        5,
      ),
    )

    expect(await rateOf(schema.wallets, WALLET)).toBe(2)
  })

  it('keeps the rate of a main currency the user renamed', async () => {
    await wallet()

    await db.transaction(async (tx) => {
      await renameCurrency(tx, WALLET, 'CHF', 'Franc')
      await updateWallet(
        tx,
        WALLET,
        { name: 'Wallet', currency: 'Franc', decimals: 2 },
        5,
      )
    })

    expect(await rateOf(schema.wallets, WALLET)).toBe(2)
  })

  it('stores the new rate with 12 significant digits', async () => {
    await wallet()

    await db.transaction((tx) =>
      updateWallet(
        tx,
        WALLET,
        { name: 'Wallet', currency: 'USD', decimals: 2 },
        1 / 3,
      ),
    )

    const [row] = await db
      .select({ rate: schema.wallets.rate })
      .from(schema.wallets)
    expect(row?.rate).toBe('0.666666666667')
  })

  it('gives its decimals to the accounts of the main currency', async () => {
    await wallet()

    await db.transaction((tx) =>
      updateWallet(
        tx,
        WALLET,
        { name: 'Wallet', currency: 'EUR', decimals: 3 },
        1.2,
      ),
    )

    const [account] = await db
      .select({ decimals: schema.accounts.decimals })
      .from(schema.accounts)
    const [row] = await db
      .select({ decimals: schema.wallets.decimals })
      .from(schema.wallets)
    expect([row?.decimals, account?.decimals]).toEqual([3, 3])
  })
})
