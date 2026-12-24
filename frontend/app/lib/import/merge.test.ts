import { eq, not } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { toBase64 } from '~/utils'
import {
  defaultCategoryId,
  findKeyedCategory,
  insertDefaultCategories,
  TRANSFERS,
} from '../categories'
import { budgetAmountId } from '../budgets'
import { insertRecord } from '../records'
import { occurrenceId } from '../recurrence'
import {
  mergeIds,
  prepareMerge,
  reviewMerge,
  suggestMergeDecisions,
} from './merge'
import { createLocalStore } from '~/sync/store'
import { selectWholeWallet } from '../export'
import {
  buildWalletExport,
  FORMAT_NAME,
  FORMAT_VERSION,
} from './one.naito.wallet'
import { detectImport } from './registry'
import { writeImport, type Decisions } from './review'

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

const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(7),
  currency: 'CHF',
  rate: '1',
  decimals: 2,
}

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const SOURCE_WALLET = uuid(100)
const CASH = uuid(101)
const SAVINGS = uuid(102)
const SHOPPING = uuid(103)
const TRANSFERS_CATEGORY = uuid(104)
const HOLIDAY = uuid(105)
const CREATED = '2026-01-01T00:00:00.000Z'

const account = (id: string, name: string) => ({
  id,
  name,
  color: '#fff',
  currency: 'CHF',
  created: CREATED,
})

const categoryRow = (
  id: string,
  name: string,
  over: Record<string, unknown> = {},
) => ({ id, name, color: '#fff', icon: 'x', ...over })

const recordRow = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  accountId: CASH,
  categoryId: SHOPPING,
  value: '-12.000000000000000000',
  payee: 'Bookshop',
  datetime: '2026-03-01T10:00:00.000Z',
  created: CREATED,
  ...over,
})

function exportFile(contents: Record<string, unknown[]>) {
  return JSON.stringify({
    formatName: FORMAT_NAME,
    formatVersion: FORMAT_VERSION,
    exportedAt: '2026-10-11T00:00:00.000Z',
    data: {
      wallet: {
        id: SOURCE_WALLET,
        name: 'Old',
        currency: 'CHF',
        created: CREATED,
      },
      contents: {
        accounts: [account(CASH, 'Cash'), account(SAVINGS, 'Savings')],
        categories: [
          categoryRow(SHOPPING, 'Shopping'),
          categoryRow(TRANSFERS_CATEGORY, 'Virements', { key: TRANSFERS }),
        ],
        labels: [
          { id: HOLIDAY, name: 'Holiday', color: '#fff', created: CREATED },
        ],
        ...contents,
      },
    },
  })
}

const BASIC = exportFile({
  records: [
    recordRow(uuid(200)),
    recordRow(uuid(201), { value: '-3.000000000000000000' }),
  ],
  record_labels: [{ id: uuid(300), recordId: uuid(200), labelId: HOLIDAY }],
})

/**
 * Review a merge of `text` with the suggested decisions, overridden by `over`
 */
async function review(text: string, over: Partial<Decisions> = {}) {
  const prepared = prepareMerge(detectImport(text), WALLET)
  const decisions = await suggestMergeDecisions(db, WALLET.id, prepared)
  for (const kind of ['accounts', 'categories', 'labels'] as const) {
    for (const [source, decision] of over[kind] ?? []) {
      decisions[kind].set(source, decision)
    }
  }
  return reviewMerge(db, prepared, decisions)
}

async function mergeChecked(text: string) {
  const reviewed = await review(text)
  await writeImport(
    db,
    reviewed,
    reviewed.rows.filter((row) => row.checked),
  )
  return reviewed
}

async function stored<
  T extends schema.Record | schema.Account | schema.Category,
>(
  table:
    typeof schema.records | typeof schema.accounts | typeof schema.categories,
): Promise<T[]> {
  return (await db.select().from(table).where(not(table.deleted))) as T[]
}

describe('merging a wallet export', () => {
  it('adds the export’s accounts, labels and records to the wallet', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))

    await mergeChecked(BASIC)

    const accounts = await stored<schema.Account>(schema.accounts)
    expect(accounts.map((one) => one.name).sort()).toEqual(['Cash', 'Savings'])
    const records = await stored<schema.Record>(schema.records)
    expect(records).toHaveLength(2)
    const links = await db.select().from(schema.recordLabels)
    expect(links).toHaveLength(1)
    const [label] = await db.select().from(schema.labels)
    expect(label).toMatchObject({ name: 'Holiday', id: links[0]!.labelId })
  })

  it('adds the records of an export merged twice once', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    await mergeChecked(BASIC)

    const again = await review(BASIC)

    expect(again.rows.map((row) => row.status)).toEqual([
      'imported',
      'imported',
    ])
    await writeImport(
      db,
      again,
      again.rows.filter((row) => row.checked),
    )
    expect(await stored(schema.records)).toHaveLength(2)
    expect(await stored(schema.accounts)).toHaveLength(2)
  })

  it('maps the export’s keyed categories onto the wallet’s own', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const prepared = prepareMerge(detectImport(BASIC), WALLET)

    const decisions = await suggestMergeDecisions(db, WALLET.id, prepared)

    const incoming = prepared.sources.categories.find(
      (row) => row.key === TRANSFERS,
    )!
    expect(decisions.categories.get(incoming.id as string)).toBe(
      await findKeyedCategory(db, WALLET.id, TRANSFERS),
    )
  })

  it('maps an export category onto the wallet’s category of the same name', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))

    await mergeChecked(BASIC)

    const [record] = await stored<schema.Record>(schema.records)
    expect(record!.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Shopping'))
    const shoppings = (await stored<schema.Category>(schema.categories)).filter(
      (one) => one.name === 'Shopping',
    )
    expect(shoppings).toHaveLength(1)
  })

  it('shows a transfer between two accounts as one row and writes both records', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const text = exportFile({
      records: [
        recordRow(uuid(210), {
          categoryId: TRANSFERS_CATEGORY,
          transferId: uuid(211),
          value: '-50.000000000000000000',
        }),
        recordRow(uuid(211), {
          accountId: SAVINGS,
          categoryId: TRANSFERS_CATEGORY,
          transferId: uuid(210),
          value: '50.000000000000000000',
        }),
      ],
    })

    const reviewed = await mergeChecked(text)

    expect(reviewed.rows).toHaveLength(1)
    const records = await stored<schema.Record>(schema.records)
    expect(records).toHaveLength(2)
    const [out, into] = records.sort(
      (a, b) => Number(a.value) - Number(b.value),
    )
    expect(out!.transferId).toBe(into!.id)
    expect(into!.transferId).toBe(out!.id)
  })

  it('puts a created category under the wallet category its parent maps to', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const text = exportFile({
      categories: [
        categoryRow(SHOPPING, 'Shopping'),
        categoryRow(uuid(110), 'Comics', { categoryId: SHOPPING }),
      ],
      records: [recordRow(uuid(220), { categoryId: uuid(110) })],
    })

    await mergeChecked(text)

    const comics = (await stored<schema.Category>(schema.categories)).find(
      (one) => one.name === 'Comics',
    )
    expect(comics!.categoryId).toBe(defaultCategoryId(WALLET.idKey, 'Shopping'))
  })

  it('moves a created category up when its mapped parent leaves it too deep', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const groceries = defaultCategoryId(WALLET.idKey, 'Food, drinks/Groceries')
    const text = exportFile({
      categories: [
        categoryRow(uuid(120), 'Épicerie'),
        categoryRow(uuid(121), 'Bio', { categoryId: uuid(120) }),
        categoryRow(uuid(122), 'Local', { categoryId: uuid(121) }),
      ],
      records: [recordRow(uuid(230), { categoryId: uuid(122) })],
    })

    const reviewed = await review(text, {
      categories: new Map([[mergeIds(WALLET.idKey).id(uuid(120)), groceries]]),
    })
    await writeImport(db, reviewed, reviewed.rows)

    const categories = await stored<schema.Category>(schema.categories)
    const bio = categories.find((one) => one.name === 'Bio')!
    const local = categories.find((one) => one.name === 'Local')!
    expect(bio.categoryId).toBe(groceries)
    expect(local.categoryId).toBe(groceries)
  })

  it('gives a created category a new id when a deleted category of the wallet holds its id', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const shopping = mergeIds(WALLET.idKey).id(SHOPPING)
    await db.insert(schema.categories).values({
      id: shopping,
      walletId: WALLET.id,
      name: 'Gone',
      color: '#fff',
      icon: 'x',
      deleted: true,
    })

    const reviewed = await review(BASIC, {
      categories: new Map([[shopping, 'create']]),
    })
    await writeImport(db, reviewed, reviewed.rows)

    const records = await stored<schema.Record>(schema.records)
    expect(records[0]!.categoryId).not.toBe(shopping)
    const [created] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.id, records[0]!.categoryId))
    expect(created).toMatchObject({ name: 'Shopping', deleted: false })
  })

  it('marks a record entered by hand with the same content as already imported', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const cash = crypto.randomUUID()
    await db.insert(schema.accounts).values({
      id: cash,
      walletId: WALLET.id,
      name: 'Cash',
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId: cash,
        categoryId: defaultCategoryId(WALLET.idKey, 'Shopping'),
        labelIds: [],
        value: '-12.00',
        payee: 'Bookshop',
        description: null,
        datetime: new Date('2026-03-01T10:00:00.000Z'),
      }),
    )

    const reviewed = await review(BASIC)

    expect(reviewed.rows.map((row) => row.status)).toEqual(['imported', 'new'])
  })

  it('merges a record dated in the future as a one-time planned payment, once across merges', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const text = exportFile({
      records: [
        recordRow(uuid(220), {
          datetime: '2099-01-10T00:00:00.000Z',
          description: 'Novel',
        }),
      ],
      record_labels: [{ id: uuid(320), recordId: uuid(220), labelId: HOLIDAY }],
    })

    const reviewed = await mergeChecked(text)
    await mergeChecked(text)

    expect(reviewed.rows).toEqual([])
    expect(await stored(schema.records)).toEqual([])
    const planned = await db.select().from(schema.planned)
    const [cash] = await stored<schema.Account>(schema.accounts).then((all) =>
      all.filter((one) => one.name === 'Cash'),
    )
    expect(planned).toMatchObject([
      {
        accountId: cash!.id,
        toAccountId: null,
        description: 'Novel',
        payee: 'Bookshop',
        value: '-12.000000000000000000',
        startDate: new Date('2099-01-10T00:00:00.000Z'),
        recurrenceRule: null,
        autoValidate: true,
      },
    ])
    const [label] = await db.select().from(schema.labels)
    expect(await db.select().from(schema.plannedLabels)).toMatchObject([
      { plannedId: planned[0]!.id, labelId: label!.id },
    ])
  })

  it('plans a transfer dated in the future from its outgoing account', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const text = exportFile({
      records: [
        recordRow(uuid(231), {
          accountId: SAVINGS,
          categoryId: TRANSFERS_CATEGORY,
          transferId: uuid(230),
          value: '50.000000000000000000',
          datetime: '2099-01-10T00:00:00.000Z',
        }),
        recordRow(uuid(230), {
          categoryId: TRANSFERS_CATEGORY,
          transferId: uuid(231),
          value: '-50.000000000000000000',
          datetime: '2099-01-10T00:00:00.000Z',
        }),
      ],
    })

    await mergeChecked(text)

    const accounts = await stored<schema.Account>(schema.accounts)
    const idOf = (name: string) => accounts.find((one) => one.name === name)!.id
    expect(await db.select().from(schema.planned)).toMatchObject([
      {
        accountId: idOf('Cash'),
        toAccountId: idOf('Savings'),
        value: '-50.000000000000000000',
      },
    ])
    expect(await stored(schema.records)).toEqual([])
  })

  it('keeps a future record of a planned payment as a record', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const text = exportFile({
      planned: [
        {
          id: uuid(410),
          accountId: CASH,
          categoryId: SHOPPING,
          value: '-12.000000000000000000',
          startDate: '2099-01-10T00:00:00.000Z',
          recurrenceRule: null,
          timezone: 'Europe/Zurich',
          autoValidate: false,
          idKey: toBase64(new Uint8Array(32).fill(4)),
          created: CREATED,
        },
      ],
      records: [
        recordRow(uuid(240), {
          plannedId: uuid(410),
          datetime: '2099-01-10T00:00:00.000Z',
        }),
      ],
    })

    await mergeChecked(text)

    expect(await stored(schema.records)).toHaveLength(1)
    expect(await db.select().from(schema.planned)).toHaveLength(1)
  })

  it('keeps the debt shares of a record and of a planned payment pointing at them', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const debt = {
      id: uuid(500),
      payee: 'Leo',
      closed: false,
      created: CREATED,
    }
    const text = exportFile({
      debts: [debt],
      planned: [
        {
          id: uuid(400),
          accountId: CASH,
          categoryId: SHOPPING,
          value: '-12.000000000000000000',
          startDate: '2027-01-05T09:00:00.000Z',
          recurrenceRule: 'FREQ=MONTHLY',
          timezone: 'Europe/Zurich',
          autoValidate: false,
          idKey: toBase64(new Uint8Array(32).fill(3)),
          created: CREATED,
        },
      ],
      planned_shares: [
        {
          id: uuid(401),
          plannedId: uuid(400),
          debtId: debt.id,
          value: '-12.000000000000000000',
        },
      ],
      records: [
        recordRow(uuid(200)),
        recordRow(uuid(201), {
          debtId: debt.id,
          shareOf: uuid(200),
          payee: 'Leo',
        }),
      ],
    })

    await mergeChecked(text)

    const records = await stored<schema.Record>(schema.records)
    const main = records.find((record) => !record.debtId)
    const share = records.find((record) => record.debtId)
    expect(share?.shareOf).toBe(main!.id)
    const [planned] = await db.select().from(schema.planned)
    const [debtRow] = await db.select().from(schema.debts)
    const shares = await db.select().from(schema.plannedShares)
    expect(shares).toEqual([
      expect.objectContaining({ plannedId: planned!.id, debtId: debtRow!.id }),
    ])
  })

  it('adds the export’s budgets with their labels and amounts, once across merges', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const idKey = new Uint8Array(32).fill(4)
    const from = new Date('2026-01-01T00:00:00.000Z')
    const budget = {
      id: uuid(600),
      categoryId: SHOPPING,
      income: false,
      startDate: from.toISOString(),
      recurrenceRule: 'FREQ=MONTHLY',
      timezone: 'Europe/Zurich',
      idKey: toBase64(idKey),
      created: CREATED,
    }
    const text = exportFile({
      budgets: [budget],
      budget_labels: [{ id: uuid(601), budgetId: budget.id, labelId: HOLIDAY }],
      budget_amounts: [
        {
          id: budgetAmountId(idKey, from),
          budgetId: budget.id,
          from: from.toISOString(),
          value: '600.000000000000000000',
        },
      ],
    })

    await mergeChecked(text)
    await mergeChecked(text)

    const [category] = (
      await stored<schema.Category>(schema.categories)
    ).filter((row) => row.name === 'Shopping')
    const [label] = await db.select().from(schema.labels)
    const budgets = await db.select().from(schema.budgets)
    expect(budgets).toEqual([
      expect.objectContaining({
        walletId: WALLET.id,
        categoryId: category!.id,
      }),
    ])
    expect(await db.select().from(schema.budgetLabels)).toEqual([
      expect.objectContaining({ budgetId: budgets[0]!.id, labelId: label!.id }),
    ])
    expect(await db.select().from(schema.budgetAmounts)).toEqual([
      expect.objectContaining({
        id: budgetAmountId(budgets[0]!.idKey, from),
        budgetId: budgets[0]!.id,
      }),
    ])
  })

  it('leaves out a budget whose every label is ignored, rather than count its whole category', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const budget = {
      id: uuid(610),
      categoryId: SHOPPING,
      income: false,
      startDate: '2026-01-01T00:00:00.000Z',
      recurrenceRule: 'FREQ=MONTHLY',
      timezone: 'Europe/Zurich',
      idKey: toBase64(new Uint8Array(32).fill(5)),
      created: CREATED,
    }
    const reviewed = await review(
      exportFile({
        budgets: [budget],
        budget_labels: [
          { id: uuid(611), budgetId: budget.id, labelId: HOLIDAY },
        ],
      }),
      { labels: new Map([[mergeIds(WALLET.idKey).id(HOLIDAY), 'ignore']]) },
    )
    await writeImport(db, reviewed, [])

    expect(await db.select().from(schema.budgets)).toEqual([])
  })

  it('adds nothing when a wallet’s own export is merged back into it', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const debt = {
      id: uuid(500),
      payee: 'Leo',
      closed: false,
      created: CREATED,
    }
    await mergeChecked(
      exportFile({
        debts: [debt],
        planned: [
          {
            id: uuid(400),
            accountId: CASH,
            categoryId: SHOPPING,
            value: '-12.000000000000000000',
            startDate: '2027-01-05T09:00:00.000Z',
            recurrenceRule: 'FREQ=MONTHLY',
            timezone: 'Europe/Zurich',
            autoValidate: false,
            idKey: toBase64(new Uint8Array(32).fill(3)),
            created: CREATED,
          },
        ],
        budgets: [
          {
            id: uuid(600),
            categoryId: SHOPPING,
            income: false,
            startDate: '2026-01-01T00:00:00.000Z',
            recurrenceRule: 'FREQ=MONTHLY',
            timezone: 'Europe/Zurich',
            idKey: toBase64(new Uint8Array(32).fill(4)),
            created: CREATED,
          },
        ],
        records: [recordRow(uuid(200), { debtId: debt.id })],
      }),
    )
    const contents = await createLocalStore(db).walletContents(WALLET.id)
    const backup = JSON.stringify(
      buildWalletExport(
        { ...WALLET, name: 'Mine', created: new Date(CREATED) },
        selectWholeWallet(contents),
        new Date(),
      ),
    )
    const categories = (await stored(schema.categories)).length

    const again = await mergeChecked(backup)

    expect(again.rows.map((row) => row.status)).toEqual(['imported'])
    expect(await db.select().from(schema.debts)).toHaveLength(1)
    expect(await db.select().from(schema.planned)).toHaveLength(1)
    expect(await db.select().from(schema.budgets)).toHaveLength(1)
    expect(await stored(schema.accounts)).toHaveLength(2)
    expect(await stored(schema.categories)).toHaveLength(categories)
  })

  it('keeps the occurrence records of a planned payment matching across merges', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const idKey = new Uint8Array(32).fill(3)
    const start = new Date('2026-01-05T09:00:00.000Z')
    const occurrence = occurrenceId(idKey, start, 'records')
    const text = exportFile({
      planned: [
        {
          id: uuid(400),
          accountId: CASH,
          categoryId: SHOPPING,
          value: '-12.000000000000000000',
          startDate: start.toISOString(),
          recurrenceRule: 'FREQ=MONTHLY',
          timezone: 'Europe/Zurich',
          autoValidate: false,
          idKey: toBase64(idKey),
          created: CREATED,
        },
      ],
      records: [
        recordRow(occurrence, {
          plannedId: uuid(400),
          datetime: start.toISOString(),
        }),
      ],
    })

    await mergeChecked(text)
    const again = await review(text)

    expect(again.rows.map((row) => row.status)).toEqual(['imported'])
    expect(await db.select().from(schema.planned)).toHaveLength(1)
    const [planned] = await db.select().from(schema.planned)
    const [record] = await stored<schema.Record>(schema.records)
    expect(record!.id).toBe(occurrenceId(planned!.idKey, start, 'records'))
  })
})
