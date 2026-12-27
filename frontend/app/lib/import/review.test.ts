import { eq, inArray, not } from 'drizzle-orm'
import * as XLSX from 'xlsx'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  defaultCategoryId,
  findKeyedCategory,
  insertDefaultCategories,
  TRANSFERS,
} from '../categories'
import {
  dismissOccurrence,
  insertPlanned,
  materialiseDue,
  occurrenceInput,
  unsettledOccurrences,
  validateOccurrence,
} from '../planned'
import { moneyToNumber } from '../money'
import { insertRecord } from '../records'
import { occurrenceId } from '../recurrence'
import { derivedId } from '../uuid'
import {
  reviewSheet,
  sheetSources,
  suggestDecisions,
  unratedCurrencies,
  walletEntities,
  writeImport,
  type Decisions,
  type ReviewedRow,
} from './review'
import { analyseSheet, readRows, readSheets, type SourceRow } from './sheet'
import { cleanText } from './sheet/text'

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
  rate: '2',
  decimals: 2,
}

const category = (path: string) => defaultCategoryId(WALLET.idKey, path)

async function seedWallet() {
  await db.insert(schema.wallets).values({
    ...WALLET,
    name: 'Wallet',
    created: new Date(),
  })
  await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
}

async function addAccount(
  name: string,
  currency = 'CHF',
  rate = '2',
  decimals = 2,
) {
  const id = crypto.randomUUID()
  await db.insert(schema.accounts).values({
    id,
    walletId: WALLET.id,
    name,
    color: '#fff',
    currency,
    rate,
    decimals,
    created: new Date(),
  })
  return id
}

async function addLabel(name: string) {
  const id = crypto.randomUUID()
  await db.insert(schema.labels).values({
    id,
    walletId: WALLET.id,
    name,
    color: '#fff',
    created: new Date(),
  })
  return id
}

let index = 0

function row(over: Partial<SourceRow> = {}): SourceRow {
  index += 1
  const payee = over.payee ?? null
  const description = over.description ?? `Row ${index}`
  return {
    index,
    datetime: new Date(2026, 10, 3),
    value: '-10.00',
    payee,
    description,
    account: 'Compte privé',
    category: null,
    subcategory: null,
    labels: [],
    currency: null,
    transfer: false,
    toAccount: null,
    pending: false,
    text: [payee, description].filter(Boolean).join('\n'),
    ...over,
  }
}

/**
 * Review `rows` with the decisions the importer suggests, as the rows step would show them
 */
async function review(
  rows: SourceRow[],
  options: {
    autoCategorise?: boolean
    walletPayees?: boolean
    decisions?: Partial<Decisions>
    rates?: Map<string, string>
  } = {},
) {
  const decisions = await suggestDecisions(db, WALLET.id, sheetSources(rows))
  for (const kind of ['accounts', 'categories', 'labels'] as const) {
    for (const [source, decision] of options.decisions?.[kind] ?? []) {
      decisions[kind].set(source, decision)
    }
  }
  return reviewSheet(db, {
    wallet: WALLET,
    rows,
    decisions,
    autoCategorise: options.autoCategorise ?? true,
    walletPayees: options.walletPayees ?? true,
    rates: options.rates,
  })
}

/**
 * Import the rows the review checks by default, as a user only pressing import would
 */
async function importChecked(rows: SourceRow[]) {
  const reviewed = await review(rows)
  await writeImport(
    db,
    reviewed,
    reviewed.rows.filter((one) => one.checked),
  )
  return reviewed
}

async function storedRecords() {
  return db
    .select()
    .from(schema.records)
    .where(not(schema.records.deleted))
    .orderBy(schema.records.datetime)
}

const statuses = (rows: ReviewedRow[]) => rows.map((one) => one.status)

describe('importing rows', () => {
  it('imports a bank export from the file to the stored records', async () => {
    await seedWallet()
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.aoa_to_sheet([
        ['Date', 'Texte comptable', 'Montant', 'Compte'],
        ['02.11.2026', 'Achats carte de débit Migros Dorigny', -35.45, 'Privé'],
        ['31.10.2026', 'Débit TWINT SBB Mobile', -2.4, 'Privé'],
      ]),
    )
    const bytes = new Uint8Array(
      XLSX.write(book, { type: 'array', bookType: 'xlsx' }),
    )
    const [sheet] = await readSheets(bytes, 'export.xlsx')
    const layout = analyseSheet(sheet!)
    const rows = readRows(sheet!, {
      ...layout,
      dateOrder: layout.dateOrder!,
      decimal: layout.decimal!,
      cleanText: true,
    })

    await importChecked(rows)

    const [account] = await db.select().from(schema.accounts)
    expect(account).toMatchObject({ name: 'Privé', currency: 'CHF' })
    expect(
      (await storedRecords()).map(
        ({ accountId, value, payee, categoryId }) => ({
          accountId,
          value,
          payee,
          categoryId,
        }),
      ),
    ).toEqual([
      {
        accountId: account!.id,
        value: '-2.400000000000000000',
        payee: 'SBB Mobile',
        categoryId: category('Transportation/Public transport'),
      },
      {
        accountId: account!.id,
        value: '-35.450000000000000000',
        payee: 'Migros Dorigny',
        categoryId: category('Food, drinks/Groceries'),
      },
    ])
  })

  it('marks every row as already imported when the same rows come again', async () => {
    await seedWallet()
    const rows = [row(), row({ value: '-20.00' })]
    await importChecked(rows)

    const again = await review(rows)

    expect(statuses(again.rows)).toEqual(['imported', 'imported'])
    expect(again.rows.some((one) => one.checked)).toBe(false)
  })

  it('tells identical rows of one file apart', async () => {
    await seedWallet()
    const twice = { description: 'SBB Mobile', value: '-2.40' }
    await importChecked([row(twice), row(twice)])

    expect(await storedRecords()).toHaveLength(2)
  })

  it('finds a row imported in another timezone by its id', async () => {
    await seedWallet()
    const zone = process.env.TZ
    // a fresh row each time, so its date is midnight in the zone of the moment
    const purchase = () =>
      row({ datetime: new Date(2026, 10, 3), description: 'Bakery' })
    try {
      process.env.TZ = 'Pacific/Auckland'
      await importChecked([purchase()])
      process.env.TZ = 'America/New_York'

      const again = await review([purchase()])

      expect(statuses(again.rows)).toEqual(['imported'])
    } finally {
      if (zone === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = zone
      }
    }
  })

  it('finds a row imported under the id of its UTC time, deleted since, and restores that record', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const purchase = row({ description: 'Bakery' })
    const legacyId = derivedId(
      WALLET.idKey,
      JSON.stringify([
        'import',
        accountId,
        purchase.datetime!.toISOString(),
        purchase.value,
        purchase.text,
        0,
      ]),
    )
    await db.transaction((tx) =>
      insertRecord(
        tx,
        {
          accountId,
          categoryId: category('Others/Missing'),
          labelIds: [],
          value: purchase.value!,
          payee: null,
          description: 'Bakery',
          datetime: purchase.datetime!,
        },
        { id: legacyId },
      ),
    )
    await db.update(schema.records).set({ deleted: true })

    const again = await review([purchase])
    expect(again.rows[0]).toMatchObject({ status: 'deleted', checked: false })
    await writeImport(db, again, again.rows)

    expect((await storedRecords()).map((record) => record.id)).toEqual([
      legacyId,
    ])
  })

  it('imports a row dated in the future as a one-time planned payment that records itself on its date', async () => {
    await seedWallet()
    const datetime = new Date('2099-01-10T00:00:00.000Z')
    const reviewed = await importChecked([
      row({
        datetime,
        payee: 'Landlord',
        description: 'Rent',
        value: '-900.00',
        labels: ['home'],
      }),
    ])

    expect(reviewed.rows[0]!.planned).toBe(true)
    expect(await storedRecords()).toEqual([])
    const [planned] = await db.select().from(schema.planned)
    expect(planned).toMatchObject({
      description: 'Rent',
      payee: 'Landlord',
      value: '-900.000000000000000000',
      startDate: datetime,
      recurrenceRule: null,
      autoValidate: true,
    })
    const [label] = await db.select().from(schema.labels)
    expect(
      (await db.select().from(schema.plannedLabels)).map(
        (link) => link.labelId,
      ),
    ).toEqual([label!.id])

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET.id, new Date('2099-01-11T00:00:00.000Z')),
    )
    expect(await storedRecords()).toMatchObject([
      { plannedId: planned!.id, datetime, value: '-900.000000000000000000' },
    ])
  })

  it('marks a row imported as a planned payment as already imported when it comes again', async () => {
    await seedWallet()
    const rows = [row({ datetime: new Date('2099-01-10T00:00:00.000Z') })]
    await importChecked(rows)

    const again = await review(rows)

    expect(again.rows[0]).toMatchObject({ status: 'imported', checked: false })
  })

  it('offers a deleted imported record again unchecked, and restores it', async () => {
    await seedWallet()
    const rows = [row()]
    await importChecked(rows)
    await db.update(schema.records).set({ deleted: true })

    const again = await review(rows)
    expect(again.rows[0]).toMatchObject({ status: 'deleted', checked: false })

    await writeImport(db, again, again.rows)
    expect(await storedRecords()).toHaveLength(1)
  })

  it('does not match rows imported into another account by id', async () => {
    await seedWallet()
    const first = await addAccount('First')
    const second = await addAccount('Second')
    const rows = [row()]
    const into = (accountId: string) =>
      review(rows, {
        decisions: { accounts: new Map([['Compte privé', accountId]]) },
      })
    const once = await into(first)
    await writeImport(db, once, once.rows)

    expect(statuses((await into(second)).rows)).toEqual(['new'])
  })

  it('marks a row matching a stored record by content as already imported', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const datetime = new Date(2026, 10, 3)
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Others/Missing'),
        labelIds: [],
        value: '-10.00',
        payee: 'Bakery',
        description: 'Bread',
        datetime,
      }),
    )

    const reviewed = await review([
      row({ datetime, payee: 'Bakery', description: 'Bread' }),
    ])

    expect(reviewed.rows[0]).toMatchObject({
      status: 'imported',
      checked: false,
    })
  })

  it('flags each hand-entered record as a possible duplicate of at most one row, the nearest in time', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Others/Missing'),
        labelIds: [],
        value: '-2.40',
        payee: 'Train',
        description: null,
        datetime: new Date(2026, 10, 4),
      }),
    )

    const reviewed = await review([
      row({ value: '-2.40', datetime: new Date(2026, 10, 2) }),
      row({ value: '-2.40', datetime: new Date(2026, 10, 3) }),
      row({ value: '-2.40', datetime: new Date(2026, 10, 9) }),
    ])

    expect(statuses(reviewed.rows)).toEqual(['new', 'duplicate', 'new'])
    expect(reviewed.rows.map((one) => one.checked)).toEqual([true, false, true])
    expect(reviewed.rows[1]!.duplicateOf?.payee).toBe('Train')
  })

  it('leaves a row without a date or an amount unreadable and unchecked', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ datetime: null }),
      row({ value: null }),
    ])

    expect(statuses(reviewed.rows)).toEqual(['unreadable', 'unreadable'])
    expect(reviewed.rows.some((one) => one.checked)).toBe(false)
  })

  it('warns about a currency other than the account’s but keeps the row checked', async () => {
    await seedWallet()
    await addAccount('Compte privé', 'CHF')

    const reviewed = await review([
      row({ currency: 'EUR' }),
      row({ currency: 'CHF' }),
    ])

    expect(
      reviewed.rows.map(({ currencyMismatch, checked }) => ({
        currencyMismatch,
        checked,
      })),
    ).toEqual([
      { currencyMismatch: true, checked: true },
      { currencyMismatch: false, checked: true },
    ])
  })

  it('creates an account in the currency of its rows', async () => {
    await seedWallet()
    await importChecked([row({ account: 'Euro', currency: 'EUR' })])

    const [account] = await db.select().from(schema.accounts)
    expect(account).toMatchObject({ name: 'Euro', currency: 'EUR' })
  })

  it('creates an account at the rate the accounts of its currency share', async () => {
    await seedWallet()
    await addAccount('Other euros', 'EUR', '3')
    await importChecked([row({ account: 'Euro', currency: 'EUR' })])

    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.name, 'Euro'))
    expect(account?.rate).toBe('3')
  })

  it('creates an account in a currency the wallet holds no account in at one unit of the main currency', async () => {
    await seedWallet()
    await importChecked([row({ account: 'Euro', currency: 'EUR' })])

    const [account] = await db.select().from(schema.accounts)
    expect(account?.rate).toBe('2')
  })

  it('creates an account in a currency new to the wallet at the rate the user gave', async () => {
    await seedWallet()
    const rows = [row({ account: 'Euro', currency: 'EUR' })]
    const reviewed = await review(rows, { rates: new Map([['EUR', '0.9']]) })
    await writeImport(db, reviewed, reviewed.rows)

    const [account] = await db.select().from(schema.accounts)
    // the wallet's rate is 2, so 0.9 units of the main currency are 1.8
    expect(account?.rate).toBe('1.8')
  })

  it('asks a rate for each currency new to the wallet that an account to create holds', async () => {
    await seedWallet()
    await addAccount('Dollars', 'USD')
    const rows = [
      row({ account: 'Euro', currency: 'EUR' }),
      row({ account: 'Euro savings', currency: 'EUR' }),
      row({ account: 'More dollars', currency: 'USD' }),
      row({ account: 'Pounds', currency: 'GBP' }),
      row({ account: 'Francs', currency: 'CHF' }),
    ]
    const sources = sheetSources(rows)
    const decisions = await suggestDecisions(db, WALLET.id, sources)
    decisions.accounts.set(
      'Pounds',
      (await walletEntities(db, WALLET.id)).accounts[0]!.id,
    )

    expect(
      unratedCurrencies(
        sources,
        decisions,
        WALLET,
        (await walletEntities(db, WALLET.id)).accounts,
      ),
    ).toEqual(['EUR'])
  })

  it('creates an account with the decimals the accounts of its currency share', async () => {
    await seedWallet()
    await addAccount('Savings', 'BTC', '2', 8)
    await importChecked([row({ account: 'Cold', currency: 'btc', value: '1' })])

    const [account] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.name, 'Cold'))
    expect(account).toMatchObject({ currency: 'BTC', decimals: 8 })
  })

  it('creates an account in a new currency with enough decimals for its rows', async () => {
    await seedWallet()
    await importChecked([
      row({ account: 'Cold', currency: '₿', value: '-0.00012345' }),
      row({ account: 'Cold', currency: '₿', value: '1.5' }),
      row({ account: 'Yen', currency: 'JPY', value: '-1200' }),
    ])

    const accounts = await db
      .select({
        name: schema.accounts.name,
        currency: schema.accounts.currency,
        decimals: schema.accounts.decimals,
      })
      .from(schema.accounts)
      .orderBy(schema.accounts.name)
    expect(accounts).toEqual([
      { name: 'Cold', currency: '₿', decimals: 8 },
      { name: 'Yen', currency: 'JPY', decimals: 0 },
    ])
    expect((await storedRecords()).map((record) => record.value)).toContain(
      '-0.000123450000000000',
    )
  })

  it('creates only the accounts, categories and labels the imported rows use', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ account: 'Kept', category: 'Hobby', labels: ['trip'] }),
      row({ account: 'Dropped', category: 'Unused', labels: ['unused'] }),
    ])

    await writeImport(db, reviewed, [reviewed.rows[0]!])

    expect(
      (await db.select().from(schema.accounts)).map((a) => a.name),
    ).toEqual(['Kept'])
    expect((await db.select().from(schema.labels)).map((l) => l.name)).toEqual([
      'trip',
    ])
    const created = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.name, 'Unused'))
    expect(created).toEqual([])
  })

  it('reuses an existing label and leaves out an ignored one', async () => {
    await seedWallet()
    const holiday = await addLabel('Holiday')
    const reviewed = await review([row({ labels: ['holiday', 'noise'] })], {
      decisions: { labels: new Map([['noise', 'ignore']]) },
    })

    await writeImport(db, reviewed, reviewed.rows)

    const links = await db.select().from(schema.recordLabels)
    expect(links.map((link) => link.labelId)).toEqual([holiday])
    expect(await db.select().from(schema.labels)).toHaveLength(1)
  })

  it('books a row under the category its category column maps to', async () => {
    await seedWallet()
    const reviewed = await review([row({ category: 'Courses' })], {
      decisions: {
        categories: new Map([['Courses', category('Food, drinks/Groceries')]]),
      },
    })

    expect(reviewed.rows[0]!.categoryId).toBe(
      category('Food, drinks/Groceries'),
    )
  })

  it('creates a category from the category column as a root category', async () => {
    await seedWallet()
    await importChecked([row({ category: 'Hobby' })])

    const [created] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.name, 'Hobby'))
    expect(created).toMatchObject({ categoryId: null })
    const [record] = await storedRecords()
    expect(record!.categoryId).toBe(created!.id)
  })

  it('books a payee under the category the wallet uses most for it', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const books = category('Life, entertainement/Books, audio, subscriptions')
    for (const day of [1, 2]) {
      await db.transaction((tx) =>
        insertRecord(tx, {
          accountId,
          categoryId: books,
          labelIds: [],
          value: '-5.00',
          payee: 'Migros Dorigny',
          description: null,
          datetime: new Date(2026, 9, day),
        }),
      )
    }

    const reviewed = await review([
      row({
        payee: 'MIGROS  Dorigny',
        description: null,
        text: 'MIGROS Dorigny',
      }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(books)
  })

  it('books a row the keywords do not know under the Missing category', async () => {
    await seedWallet()
    const reviewed = await review([row({ description: 'Zzyzx 42' })])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Others/Missing'))
  })

  it('brings back a deleted Missing category to book the rows nothing categorises, at the root when its parent is gone', async () => {
    await seedWallet()
    await db
      .update(schema.categories)
      .set({ deleted: true })
      .where(
        inArray(schema.categories.id, [
          category('Others'),
          category('Others/Missing'),
        ]),
      )

    const reviewed = await importChecked([row({ description: 'Zzyzx 42' })])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Others/Missing'))
    expect(reviewed.created.categories.has(category('Others/Missing'))).toBe(
      true,
    )
    const [missing] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.id, category('Others/Missing')))
    expect(missing).toMatchObject({ deleted: false, categoryId: null })
  })

  it('files a cash withdrawal as a transfer out of the wallet', async () => {
    await seedWallet()
    const reviewed = await importChecked([
      row({ ...cleanText('Retrait Lausanne Gare'), value: '-100.00' }),
    ])

    const transfers = await findKeyedCategory(db, WALLET.id, TRANSFERS)
    expect(reviewed.rows[0]!.categoryId).toBe(transfers)
    expect(await storedRecords()).toMatchObject([{ transferId: null }])
  })

  it('keeps a card payment through a cash machine network out of the transfers', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ description: 'Pagamento POS Bancomat Coop', value: '-23.40' }),
      row({ description: 'Compra Multibanco Pingo Doce', value: '-12.10' }),
    ])

    const transfers = await findKeyedCategory(db, WALLET.id, TRANSFERS)
    expect(reviewed.rows.map((one) => one.categoryId)).not.toContain(transfers)
  })

  it('books a cash withdrawal the way the wallet already books its payee', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Food, drinks/Groceries'),
        labelIds: [],
        value: '-20.00',
        payee: 'Bancomat Migros',
        description: null,
        datetime: new Date(2026, 9, 1),
      }),
    )

    const reviewed = await review([
      row({ payee: 'Bancomat Migros', value: '-50.00' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(
      category('Food, drinks/Groceries'),
    )
  })

  it('books money coming in that the keywords do not know under Income', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ value: '120.00', description: 'Zzyzx 42' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Income'))
  })

  it('books money coming in for an invoice under Wage, invoices, even from a shop', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ value: '800.00', description: 'Rechnung 2026-14 Coop' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Income/Wage, invoices'))
  })

  it('books money coming back from a shop under Refunds', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ value: '12.00', description: 'Migros Dorigny' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(
      category('Income/Refunds (tax, purchase)'),
    )
  })

  it('leaves money going out under an income word in the Missing category', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ value: '-4000.00', description: 'Salaire novembre' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Others/Missing'))
  })

  it('books a row only a generic word recognises under the parent category', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ description: 'Zzyzx Food Market' }),
      row({ description: 'Boutique Zzyzx' }),
    ])

    expect(reviewed.rows.map((one) => one.categoryId)).toEqual([
      category('Food, drinks'),
      category('Shopping'),
    ])
  })

  it('books a row under the rule with the longest phrase it holds', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ description: 'Coop Bau+Hobby Ecublens' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Shopping/Home, garden'))
  })

  it('learns the category of a payee only from records going the same way', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category(
          'Life, entertainement/Books, audio, subscriptions',
        ),
        labelIds: [],
        value: '-5.00',
        payee: 'Migros Dorigny',
        description: null,
        datetime: new Date(2026, 9, 1),
      }),
    )

    const reviewed = await review([
      row({
        value: '5.00',
        payee: 'Migros Dorigny',
        description: null,
        text: 'Migros Dorigny',
      }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(
      category('Income/Refunds (tax, purchase)'),
    )
  })

  it('does not learn the category of a payee from records left in the Missing category', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Others/Missing'),
        labelIds: [],
        value: '-5.00',
        payee: 'Migros Dorigny',
        description: null,
        datetime: new Date(2026, 9, 1),
      }),
    )

    const reviewed = await review([
      row({
        payee: 'Migros Dorigny',
        description: null,
        text: 'Migros Dorigny',
      }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(
      category('Food, drinks/Groceries'),
    )
  })

  it('books money coming in for rent under Rental income', async () => {
    await seedWallet()
    const reviewed = await review([
      row({ value: '1500.00', description: 'Loyer décembre' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Income/Rental income'))
  })

  it('does not learn the category of a payee from adjustments', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Adjustments'),
        labelIds: [],
        value: '-5.00',
        payee: 'Zzyzx',
        description: null,
        datetime: new Date(2026, 9, 1),
      }),
    )

    const reviewed = await review([
      row({ payee: 'Zzyzx', description: null, text: 'Zzyzx' }),
    ])

    expect(reviewed.rows[0]!.categoryId).toBe(category('Others/Missing'))
  })

  it('keeps every row in the Missing category when auto-assigning is off', async () => {
    await seedWallet()
    const reviewed = await review([row({ description: 'Migros' })], {
      autoCategorise: false,
    })

    expect(reviewed.rows[0]!.categoryId).toBe(category('Others/Missing'))
  })

  it('writes the category the user picked for a row', async () => {
    await seedWallet()
    const reviewed = await review([row()])
    const picked = category('Housing/Rent')

    await writeImport(db, reviewed, [
      { ...reviewed.rows[0]!, categoryId: picked },
    ])

    const [record] = await storedRecords()
    expect(record!.categoryId).toBe(picked)
  })

  it('suggests an existing account by its name, whatever the case', async () => {
    await seedWallet()
    const existing = await addAccount('compte PRIVÉ')

    const decisions = await suggestDecisions(
      db,
      WALLET.id,
      sheetSources([row()]),
    )

    expect(decisions.accounts.get('Compte privé')).toBe(existing)
  })

  it('suggests creating what the wallet does not have', async () => {
    await seedWallet()
    const decisions = await suggestDecisions(
      db,
      WALLET.id,
      sheetSources([row({ category: 'Hobby', labels: ['trip'] })]),
    )

    expect(decisions.accounts.get('Compte privé')).toBe('create')
    expect(decisions.categories.get('Hobby')).toBe('create')
    expect(decisions.labels.get('trip')).toBe('create')
  })

  it('does not suggest a deleted account', async () => {
    await seedWallet()
    const gone = await addAccount('Compte privé')
    await db
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, gone))

    const decisions = await suggestDecisions(
      db,
      WALLET.id,
      sheetSources([row()]),
    )

    expect(decisions.accounts.get('Compte privé')).toBe('create')
  })
})

describe('payees with a store number', () => {
  const BOOKS = category('Life, entertainement/Books, audio, subscriptions')

  /**
   * Store a record of each payee, all under Books
   */
  async function addPayees(...payees: string[]) {
    const accountId = await addAccount('Compte privé')
    for (const [i, payee] of payees.entries()) {
      await db.transaction((tx) =>
        insertRecord(tx, {
          accountId,
          categoryId: BOOKS,
          labelIds: [],
          value: '-5.00',
          payee,
          description: null,
          datetime: new Date(2026, 8, i + 1),
        }),
      )
    }
  }

  const payees = (rows: ReviewedRow[]) =>
    rows.map((one) => one.records[0]!.payee)

  it.each([
    ['Migros', 'MIGROS 4471'],
    ['Migros 12', 'MIGROS 12 4471'],
    ['Amazon', 'AMAZON 2K4AB81'],
  ])('books %s and %s as one payee', async (stored, imported) => {
    await seedWallet()
    await addPayees(stored)

    const reviewed = await review([row({ payee: imported })])

    expect(reviewed.rows[0]!.categoryId).toBe(BOOKS)
    expect(payees(reviewed.rows)).toEqual([stored])
  })

  it.each([
    ['Studio 54', 'Studio 55'],
    ['1001 Pizza', '2002 Pizza'],
    ['Les 3Suisses', 'Les Halles'],
    ['Migros', 'Migros Bank'],
  ])('keeps %s and %s apart', async (stored, imported) => {
    await seedWallet()
    await addPayees(stored)

    const reviewed = await review([row({ payee: imported })])

    expect(reviewed.rows[0]!.categoryId).not.toBe(BOOKS)
    expect(payees(reviewed.rows)).toEqual([imported])
  })

  it('takes the spelling the wallet uses most among those without a number', async () => {
    await seedWallet()
    await addPayees(
      'MIGROS 4471',
      'MIGROS 4471',
      'MIGROS 4471',
      'migros',
      'Migros',
      'Migros',
    )

    const reviewed = await review([row({ payee: 'MIGROS 2203' })])

    expect(payees(reviewed.rows)).toEqual(['Migros'])
    expect(reviewed.rows[0]!.shown.payee).toBe('Migros')
  })

  it('keeps the name of the file when the wallet only knows the payee with a number', async () => {
    await seedWallet()
    await addPayees('MIGROS 4471')

    const reviewed = await review([row({ payee: 'MIGROS 2203' })])

    expect(payees(reviewed.rows)).toEqual(['MIGROS 2203'])
  })

  it('keeps the names of the file when the option is off', async () => {
    await seedWallet()
    await addPayees('Migros')

    const reviewed = await review([row({ payee: 'MIGROS 4471' })], {
      walletPayees: false,
    })

    expect(payees(reviewed.rows)).toEqual(['MIGROS 4471'])
  })

  it('marks a row as already imported whether or not it took the name of the wallet', async () => {
    await seedWallet()
    await addPayees('Migros')
    const rows = [row({ payee: 'MIGROS 4471' })]
    await importChecked(rows)

    const renamed = await review(rows)
    const kept = await review(rows, { walletPayees: false })

    expect(statuses([...renamed.rows, ...kept.rows])).toEqual([
      'imported',
      'imported',
    ])
  })

  it('finds a record entered with the name of the file by its content', async () => {
    await seedWallet()
    await addPayees('Migros', 'Migros', 'MIGROS 4471')

    const reviewed = await review([
      row({
        payee: 'MIGROS 4471',
        description: null,
        value: '-5.00',
        datetime: new Date(2026, 8, 3),
      }),
    ])

    expect(statuses(reviewed.rows)).toEqual(['imported'])
  })
})

describe('rows paying a planned payment', () => {
  // monthly on the 3rd, from October 2026
  async function addPlanned(
    accountId: string,
    over: { autoValidate?: boolean; value?: string; categoryId?: string } = {},
  ) {
    const id = await db.transaction((tx) =>
      insertPlanned(tx, {
        accountId,
        toAccountId: null,
        categoryId: over.categoryId ?? category('Housing/Rent'),
        debtId: null,
        labelIds: [],
        value: over.value ?? '-900.00',
        payee: 'Landlord',
        description: 'Rent',
        startDate: new Date(2026, 9, 3),
        recurrenceRule: 'FREQ=MONTHLY',
        autoValidate: over.autoValidate ?? false,
      }),
    )
    const [planned] = await db
      .select()
      .from(schema.planned)
      .where(eq(schema.planned.id, id))
    return planned!
  }

  const rent = (day: number) =>
    row({
      datetime: new Date(2026, 10, day),
      value: '-900.00',
      payee: 'Immo SA',
      description: 'Loyer novembre',
    })

  it('validates the nearest open occurrence of a planned payment of the same amount', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const planned = await addPlanned(accountId)

    const reviewed = await importChecked([rent(4)])

    expect(reviewed.rows[0]!.validates?.id).toBe(planned.id)
    expect(await storedRecords()).toMatchObject([
      {
        id: occurrenceId(planned.idKey, new Date(2026, 10, 3), 'records'),
        plannedId: planned.id,
        categoryId: category('Housing/Rent'),
        payee: 'Landlord',
        description: 'Loyer novembre',
        datetime: new Date(2026, 10, 4),
      },
    ])
  })

  it('replaces the record an occurrence validated itself with by the row', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const planned = await addPlanned(accountId, { autoValidate: true })
    await db.transaction((tx) =>
      materialiseDue(tx, WALLET.id, new Date(2026, 10, 10)),
    )

    const reviewed = await importChecked([rent(4)])

    expect(reviewed.rows[0]).toMatchObject({ status: 'new', checked: true })
    expect(await storedRecords()).toMatchObject([
      { datetime: new Date(2026, 9, 3), description: 'Rent' },
      {
        id: occurrenceId(planned.idKey, new Date(2026, 10, 3), 'records'),
        datetime: new Date(2026, 10, 4),
        description: 'Loyer novembre',
      },
    ])
  })

  it('marks a row that validated an occurrence as already imported when it comes again, keeping what the user edited since', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await addPlanned(accountId)
    await importChecked([rent(4)])
    await db.update(schema.records).set({ payee: 'My landlord' })

    const again = await review([rent(4)])

    expect(again.rows[0]).toMatchObject({ status: 'imported', checked: false })
  })

  it('leaves an occurrence that another imported payment settled to that payment', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await addPlanned(accountId)
    await importChecked([rent(4)])

    const reviewed = await review([
      row({
        datetime: new Date(2026, 10, 5),
        value: '-900.00',
        description: 'Ordre permanent',
      }),
    ])

    expect(reviewed.rows[0]!.validates).toBeNull()
  })

  it('leaves a row of another amount out of a planned payment', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await addPlanned(accountId, { value: '-950.00' })

    const reviewed = await review([rent(3)])

    expect(reviewed.rows[0]!.validates).toBeNull()
  })

  it('validates an occurrence with a row of the same payee up to half the interval away and a tenth off the amount', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const planned = await addPlanned(accountId)

    const reviewed = await review([
      row({ ...rent(12), value: '-950.00', payee: 'Landlord' }),
    ])

    expect(reviewed.rows[0]!.validates?.id).toBe(planned.id)
    expect(reviewed.rows[0]).toMatchObject({ checked: true, changedFrom: null })
  })

  it('leaves a row of another payee a week off out of a planned payment', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await addPlanned(accountId)

    const reviewed = await review([rent(10)])

    expect(reviewed.rows[0]!.validates).toBeNull()
  })

  it('gives a planned payment under Missing the category of the row paying it', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const planned = await addPlanned(accountId, {
      categoryId: category('Others/Missing'),
    })

    await importChecked([{ ...rent(4), category: 'Logement' }])

    const [stored] = await db
      .select()
      .from(schema.planned)
      .where(eq(schema.planned.id, planned.id))
    const [record] = await storedRecords()
    expect(record!.categoryId).not.toBe(category('Others/Missing'))
    expect(stored!.categoryId).toBe(record!.categoryId)
  })

  it('leaves a dismissed occurrence dismissed', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const planned = await addPlanned(accountId)
    await db.transaction((tx) =>
      dismissOccurrence(tx, planned, new Date(2026, 10, 3)),
    )

    const reviewed = await review([rent(3)])

    expect(reviewed.rows[0]!.validates).toBeNull()
  })

  it('validates each occurrence with one row at most, the nearest', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await addPlanned(accountId)

    const reviewed = await review([rent(1), rent(3)])

    expect(reviewed.rows.map((one) => Boolean(one.validates))).toEqual([
      false,
      true,
    ])
  })
})

describe('pending payments', () => {
  const hold = (over: Partial<SourceRow> = {}) =>
    row({
      datetime: new Date(2026, 10, 3),
      value: '-150.00',
      payee: 'Shell',
      description: 'Card reservation',
      pending: true,
      ...over,
    })
  const booked = (over: Partial<SourceRow> = {}) =>
    row({
      datetime: new Date(2026, 10, 3),
      value: '-150.00',
      payee: 'Shell',
      description: 'Card reservation',
      ...over,
    })

  async function storedPlanned() {
    return db.select().from(schema.planned).orderBy(schema.planned.startDate)
  }

  it('imports a pending payment as a one-time planned payment that waits for validation, even in the past', async () => {
    await seedWallet()

    const reviewed = await importChecked([hold()])

    expect(reviewed.rows[0]!.planned).toBe(true)
    expect(await storedPlanned()).toMatchObject([
      {
        payee: 'Shell',
        value: '-150.000000000000000000',
        startDate: new Date(2026, 10, 3),
        recurrenceRule: null,
        autoValidate: false,
      },
    ])
    await db.transaction((tx) =>
      materialiseDue(tx, WALLET.id, new Date(2026, 10, 20)),
    )
    expect(await storedRecords()).toEqual([])
  })

  it('marks a pending payment as already imported when it comes again pending', async () => {
    await seedWallet()
    await importChecked([hold()])

    const again = await review([hold()])

    expect(again.rows[0]).toMatchObject({ status: 'imported', checked: false })
  })

  it('pays a pending payment with its booked row of the same amount', async () => {
    await seedWallet()
    await importChecked([hold()])
    const [planned] = await storedPlanned()

    const reviewed = await importChecked([booked()])

    expect(reviewed.rows[0]).toMatchObject({
      status: 'new',
      checked: true,
      changedFrom: null,
    })
    expect(await storedRecords()).toMatchObject([
      {
        id: occurrenceId(planned!.idKey, new Date(2026, 10, 3), 'records'),
        plannedId: planned!.id,
        value: '-150.000000000000000000',
      },
    ])
  })

  it('pays a pending payment with a booked row of the same payee up to ten days later at any amount, unchecked and showing the pending amount', async () => {
    await seedWallet()
    await importChecked([hold()])
    const [planned] = await storedPlanned()

    const reviewed = await review([
      booked({ datetime: new Date(2026, 10, 12), value: '-62.40' }),
    ])

    expect(reviewed.rows[0]).toMatchObject({ status: 'new', checked: false })
    expect(reviewed.rows[0]!.validates?.id).toBe(planned!.id)
    expect(moneyToNumber(reviewed.rows[0]!.changedFrom!)).toBe(-150)
    await writeImport(db, reviewed, reviewed.rows)
    expect(await storedRecords()).toMatchObject([
      {
        id: occurrenceId(planned!.idKey, new Date(2026, 10, 3), 'records'),
        value: '-62.400000000000000000',
      },
    ])
  })

  it('pairs booked rows with the pending payments of their own amount before nearer ones', async () => {
    await seedWallet()
    await importChecked([
      hold({ datetime: new Date(2026, 10, 1), value: '-10.00' }),
      hold({ datetime: new Date(2026, 10, 2), value: '-50.00' }),
    ])

    const reviewed = await review([
      booked({ datetime: new Date(2026, 10, 4), value: '-10.00' }),
      booked({ datetime: new Date(2026, 10, 4), value: '-50.00' }),
    ])

    expect(reviewed.rows.map((one) => one.changedFrom)).toEqual([null, null])
    expect(reviewed.rows.map((one) => one.validates?.startDate)).toEqual([
      new Date(2026, 10, 1),
      new Date(2026, 10, 2),
    ])
  })

  it('keeps the category and labels the user gave a validated pending payment when its booked row replaces it', async () => {
    await seedWallet()
    await importChecked([hold()])
    const [planned] = await storedPlanned()
    const label = await addLabel('Road trip')
    await db.transaction(async (tx) =>
      validateOccurrence(tx, planned!, planned!.startDate, {
        ...(await occurrenceInput(tx, planned!, planned!.startDate)),
        categoryId: category('Transportation/Public transport'),
        labelIds: [label],
      }),
    )

    const reviewed = await review([booked({ value: '-62.40' })])
    await writeImport(db, reviewed, reviewed.rows)

    const [record] = await storedRecords()
    expect(record).toMatchObject({
      value: '-62.400000000000000000',
      categoryId: category('Transportation/Public transport'),
    })
    const links = await db
      .select()
      .from(schema.recordLabels)
      .where(not(schema.recordLabels.deleted))
    expect(links.map((link) => link.labelId)).toEqual([label])
  })

  it('flags the record of the same amount as the duplicate before a nearer one of a pending payment', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await importChecked([hold({ value: '-120.00' })])
    const [planned] = await storedPlanned()
    await db.transaction(async (tx) =>
      validateOccurrence(tx, planned!, planned!.startDate, {
        ...(await occurrenceInput(tx, planned!, planned!.startDate)),
        datetime: new Date(2026, 10, 4),
      }),
    )
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Others/Missing'),
        labelIds: [],
        value: '-8.40',
        payee: 'Shell',
        description: null,
        datetime: new Date(2026, 10, 6),
      }),
    )

    const reviewed = await review([
      booked({ datetime: new Date(2026, 10, 4), value: '-8.40' }),
    ])

    expect(reviewed.rows[0]!.duplicateOf?.value).toBe('-8.400000000000000000')
  })

  it('keeps a row paying a pending payment out of the possible duplicates of another one', async () => {
    await seedWallet()
    await importChecked([
      hold({ datetime: new Date(2026, 10, 1), value: '-30.00' }),
      hold({ value: '-150.00' }),
    ])
    const [first] = await storedPlanned()
    await db.transaction(async (tx) =>
      validateOccurrence(
        tx,
        first!,
        first!.startDate,
        await occurrenceInput(tx, first!, first!.startDate),
      ),
    )

    const reviewed = await review([booked()])

    expect(reviewed.rows[0]).toMatchObject({ status: 'new', checked: true })
    expect(reviewed.rows[0]!.validates?.value).toBe('-150.000000000000000000')
  })

  it('flags a booked row as a possible duplicate of a validated pending payment the user moved, whatever its amount', async () => {
    await seedWallet()
    await importChecked([hold()])
    const [planned] = await storedPlanned()
    await db.transaction(async (tx) =>
      validateOccurrence(tx, planned!, planned!.startDate, {
        ...(await occurrenceInput(tx, planned!, planned!.startDate)),
        datetime: new Date(2026, 10, 4),
      }),
    )

    const reviewed = await review([booked({ value: '-62.40' })])

    expect(reviewed.rows[0]).toMatchObject({
      status: 'duplicate',
      checked: false,
    })
    expect(reviewed.rows[0]!.duplicateOf?.value).toBe('-150.000000000000000000')
  })
})

describe('recurring payments', () => {
  const today = new Date()
  // midnight on `day` of the month `months` months before this one
  const monthsAgo = (months: number, day = 15) =>
    new Date(today.getFullYear(), today.getMonth() - months, day)
  const daysAgo = (days: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)

  const netflix = (datetime: Date) =>
    row({
      datetime,
      value: '-15.90',
      payee: 'Netflix',
      description: 'Abonnement',
    })

  async function storedPlanned() {
    return db.select().from(schema.planned).where(not(schema.planned.deleted))
  }

  /**
   * Get the occurrences of `planned` up to `to` included that neither a record nor a dismissal settles
   */
  async function waiting(planned: schema.Planned, to: Date) {
    const records = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.plannedId, planned.id))
    const entries = await db
      .select()
      .from(schema.plannedEntries)
      .where(eq(schema.plannedEntries.plannedId, planned.id))
    return unsettledOccurrences(
      planned,
      records.filter((one) => !one.deleted),
      entries.filter((one) => !one.deleted),
      planned.startDate,
      new Date(to.getTime() + 1),
    )
  }

  it('links monthly payments of one payee, stored ones included, to a planned payment waiting for validation', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    const storedId = await db.transaction((tx) =>
      insertRecord(tx, {
        accountId,
        categoryId: category('Others/Missing'),
        labelIds: [],
        value: '-15.90',
        payee: 'Netflix',
        description: 'Abonnement',
        datetime: monthsAgo(4),
      }),
    )

    const reviewed = await importChecked(
      [3, 2, 1].map((n) => netflix(monthsAgo(n))),
    )

    expect(reviewed.series).toHaveLength(1)
    const [planned] = await storedPlanned()
    expect(planned).toMatchObject({
      accountId,
      payee: 'Netflix',
      startDate: monthsAgo(4),
      recurrenceRule: 'FREQ=MONTHLY',
      autoValidate: false,
    })
    const records = await storedRecords()
    expect(records.map((one) => one.plannedId)).toEqual(
      Array(4).fill(planned!.id),
    )
    expect(records.map((one) => one.id)).toEqual([
      storedId,
      ...[3, 2, 1].map((n) =>
        occurrenceId(planned!.idKey, monthsAgo(n), 'records'),
      ),
    ])
    expect(await waiting(planned!, monthsAgo(1))).toEqual([])
  })

  it('finds the monthly payments of one payee at different stores', async () => {
    await seedWallet()

    const reviewed = await review(
      [3, 2, 1].map((n) => ({
        ...netflix(monthsAgo(n)),
        payee: `FITNESS PARK ${4470 + n}`,
      })),
    )

    expect(reviewed.series).toHaveLength(1)
  })

  it('follows the day of the latest payment when an earlier one came a few days off', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')

    await importChecked([
      netflix(monthsAgo(3, 13)),
      netflix(monthsAgo(2)),
      netflix(monthsAgo(1)),
    ])

    const [planned] = await storedPlanned()
    expect(planned!.startDate).toEqual(monthsAgo(3))
    expect((await storedRecords())[0]).toMatchObject({
      id: occurrenceId(planned!.idKey, monthsAgo(3), 'records'),
      datetime: monthsAgo(3, 13),
      accountId,
    })
  })

  it('finds a payment every two weeks', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    await importChecked([56, 42, 28, 14].map((n) => netflix(daysAgo(n))))

    const [planned] = await storedPlanned()
    expect(planned!.recurrenceRule).toMatch(/^FREQ=WEEKLY;INTERVAL=2;BYDAY=/)
  })

  it('finds a yearly payment from two payments', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    await importChecked([netflix(monthsAgo(18)), netflix(monthsAgo(6))])

    const [planned] = await storedPlanned()
    expect(planned!.recurrenceRule).toBe('FREQ=YEARLY')
  })

  it('finds no monthly payment in two payments', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    const reviewed = await review([2, 1].map((n) => netflix(monthsAgo(n))))

    expect(reviewed.series).toEqual([])
  })

  it('judges whether payments stopped by the newest row of the file', async () => {
    await seedWallet()
    await addAccount('Compte privé')
    const payments = [5, 4, 3].map((n) => netflix(monthsAgo(n)))
    const later = row({
      datetime: daysAgo(1),
      value: '-80.00',
      payee: 'Migros',
    })

    const old = await review(payments)
    const stopped = await review([...payments, later])

    expect(old.series).toHaveLength(1)
    expect(stopped.series).toEqual([])
  })

  it('finds a monthly payment that missed a month, and dismisses that month', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    await importChecked([5, 4, 2, 1].map((n) => netflix(monthsAgo(n))))

    const [planned] = await storedPlanned()
    expect(planned!.startDate).toEqual(monthsAgo(5))
    expect(await waiting(planned!, monthsAgo(1))).toEqual([])
  })

  it('takes payments up to a tenth off the latest amount, which the planned payment follows', async () => {
    await seedWallet()
    await addAccount('Compte privé')
    const paying = (datetime: Date, value: string) =>
      row({ ...netflix(datetime), value })

    await importChecked([
      paying(monthsAgo(3), '-15.90'),
      paying(monthsAgo(2), '-16.50'),
      paying(monthsAgo(2, 20), '-25.00'),
      paying(monthsAgo(1), '-17.00'),
    ])

    const [planned] = await storedPlanned()
    expect(moneyToNumber(planned!.value)).toBe(-17)
    expect(
      (await storedRecords()).map((one) => [
        moneyToNumber(one.value),
        one.plannedId,
      ]),
    ).toEqual([
      [-15.9, planned!.id],
      [-16.5, planned!.id],
      [-25, null],
      [-17, planned!.id],
    ])
  })

  it('takes a payment a week off its date, and leaves an extra payment as a plain record', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    await importChecked([
      netflix(monthsAgo(4)),
      netflix(monthsAgo(3, 22)),
      netflix(monthsAgo(2)),
      netflix(monthsAgo(2, 25)),
      netflix(monthsAgo(1)),
    ])

    const [planned] = await storedPlanned()
    expect((await storedRecords()).map((one) => one.plannedId)).toEqual([
      planned!.id,
      planned!.id,
      planned!.id,
      null,
      planned!.id,
    ])
  })

  it('finds nothing more when the same rows come again', async () => {
    await seedWallet()
    await addAccount('Compte privé')
    await importChecked([3, 2, 1].map((n) => netflix(monthsAgo(n))))

    const again = await review([4, 3, 2, 1].map((n) => netflix(monthsAgo(n))))

    expect(again.series).toEqual([])
  })

  it('finds nothing a planned payment of the same account and payee already covers', async () => {
    await seedWallet()
    const accountId = await addAccount('Compte privé')
    await db.transaction((tx) =>
      insertPlanned(tx, {
        accountId,
        toAccountId: null,
        categoryId: category('Others/Missing'),
        debtId: null,
        labelIds: [],
        value: '-15.90',
        payee: 'Netflix',
        description: null,
        startDate: monthsAgo(-1),
        recurrenceRule: 'FREQ=MONTHLY',
        autoValidate: false,
      }),
    )

    const reviewed = await review([3, 2, 1].map((n) => netflix(monthsAgo(n))))

    expect(reviewed.series).toEqual([])
  })

  it('dismisses the occurrence of a row the user leaves out, so nothing before the last payment waits for validation', async () => {
    await seedWallet()
    await addAccount('Compte privé')
    const reviewed = await review(
      [4, 3, 2, 1].map((n) => netflix(monthsAgo(n))),
    )

    await writeImport(
      db,
      reviewed,
      reviewed.rows.filter((one) => one.key !== 1),
    )

    const [planned] = await storedPlanned()
    expect(await storedRecords()).toHaveLength(3)
    expect(await waiting(planned!, monthsAgo(1))).toEqual([])
  })

  it('imports the rows of a series the user turned off as plain records', async () => {
    await seedWallet()
    await addAccount('Compte privé')
    const reviewed = await review([3, 2, 1].map((n) => netflix(monthsAgo(n))))

    await writeImport(db, { ...reviewed, series: [] }, reviewed.rows)

    expect(await storedPlanned()).toEqual([])
    expect((await storedRecords()).map((one) => one.plannedId)).toEqual([
      null,
      null,
      null,
    ])
  })

  it('does not plan a payment twice when a row dated in the future falls on a later payment of the series', async () => {
    await seedWallet()
    await addAccount('Compte privé')

    await importChecked([3, 2, 1, -2].map((n) => netflix(monthsAgo(n))))

    const recurring = (await storedPlanned()).find(
      (one) => one.recurrenceRule !== null,
    )!
    const settled = await waiting(recurring, monthsAgo(-2))
    expect(settled).not.toContainEqual(monthsAgo(-2))
  })
})

describe('transfers and subcategories in a spreadsheet', () => {
  const transfer = (over: Partial<SourceRow>) =>
    row({ transfer: true, ...over })

  it('creates a subcategory under the category it belongs to', async () => {
    await seedWallet()
    await importChecked([row({ category: 'Club', subcategory: 'Cotisation' })])

    const [club] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.name, 'Club'))
    const [fee] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.name, 'Cotisation'))
    expect(fee!.categoryId).toBe(club!.id)
    expect((await storedRecords())[0]!.categoryId).toBe(fee!.id)
  })

  it('pairs two rows naming each other’s account into one transfer, whatever their amounts', async () => {
    await seedWallet()
    const bank = await addAccount('Banque')
    const crypto = await addAccount('Crypto', 'BTC', '8800')
    const reviewed = await importChecked([
      transfer({ account: 'Banque', toAccount: 'Crypto', value: '-5' }),
      transfer({
        account: 'Crypto',
        toAccount: 'Banque',
        value: '0.0011',
        datetime: new Date(2026, 10, 4),
      }),
    ])

    expect(reviewed.rows).toHaveLength(1)
    const [out, into] = reviewed.rows[0]!.records
    expect(reviewed.rows[0]!.categoryId).toBe(category('Transfers'))
    expect(
      [out, into].map((record) => [record!.accountId, record!.value]),
    ).toEqual([
      [bank, '-5'],
      [crypto, '0.0011'],
    ])
    expect(out!.transferId).toBe(into!.id)
    expect(into!.transferId).toBe(out!.id)
  })

  it('keeps a category whose name holds a slash apart from a subcategory', async () => {
    await seedWallet()
    const { categories } = sheetSources([
      row({ category: 'Club/Fees' }),
      row({ category: 'Club', subcategory: 'Fees' }),
    ])

    expect(categories).toHaveLength(3)
  })

  it('pairs a named transfer with the row of the opposite amount before a nearer one', async () => {
    await seedWallet()
    const reviewed = await review([
      transfer({ account: 'Banque', toAccount: 'Épargne', value: '-1000' }),
      transfer({ account: 'Épargne', toAccount: 'Banque', value: '5' }),
      transfer({
        account: 'Épargne',
        toAccount: 'Banque',
        value: '1000',
        datetime: new Date(2026, 10, 5),
      }),
    ])

    expect(
      reviewed.rows.map((one) => one.records.map((record) => record.value)),
    ).toContainEqual(['-1000', '1000'])
  })

  it('pairs two transfers that name no account by their opposite amounts', async () => {
    await seedWallet()
    const reviewed = await review([
      transfer({ account: 'Banque', value: '-30' }),
      transfer({ account: 'Banque', value: '-12' }),
      transfer({ account: 'Épargne', value: '30' }),
    ])

    expect(
      reviewed.rows.map((one) => one.records.map((record) => record.value)),
    ).toEqual([['-30', '30'], ['-12']])
    expect(reviewed.rows[1]!.categoryId).toBe(category('Transfers'))
  })

  it('pairs two transfers between accounts of different currencies, whatever their amounts', async () => {
    await seedWallet()
    const reviewed = await review([
      transfer({ account: 'Banque', currency: 'CHF', value: '-100' }),
      transfer({ account: 'Revolut', currency: 'EUR', value: '107.42' }),
    ])

    expect(
      reviewed.rows.map((one) => one.records.map((record) => record.value)),
    ).toEqual([['-100', '107.42']])
  })

  it('keeps two transfers in different currencies apart when they happened at different moments', async () => {
    await seedWallet()
    const reviewed = await review([
      transfer({ account: 'Banque', currency: 'CHF', value: '-100' }),
      transfer({
        account: 'Revolut',
        currency: 'EUR',
        value: '50',
        datetime: new Date(2026, 10, 4),
      }),
    ])

    expect(reviewed.rows).toHaveLength(2)
  })

  it('takes a row the user filed under Transfers as a transfer', async () => {
    await seedWallet()
    const reviewed = await review(
      [
        row({ account: 'Banque', category: 'Virement', value: '-30' }),
        row({ account: 'Épargne', category: 'Virement', value: '30' }),
      ],
      {
        decisions: {
          categories: new Map([['Virement', category('Transfers')]]),
        },
      },
    )

    expect(reviewed.rows).toHaveLength(1)
    expect(reviewed.rows[0]!.records).toHaveLength(2)
  })

  it('gives a transfer whose other account has no row a counterpart, converted at the rates of the two accounts', async () => {
    await seedWallet()
    const bank = await addAccount('Banque')
    const crypto = await addAccount('Crypto', 'BTC', '8800')
    const rows = [
      transfer({ account: 'Banque', toAccount: 'Crypto', value: '-5' }),
    ]
    await importChecked(rows)

    const records = await storedRecords()
    const out = records.find((record) => record.accountId === bank)!
    const into = records.find((record) => record.accountId === crypto)!
    expect(Number(into.value)).toBeCloseTo((5 * 2) / 8800, 12)
    expect(into.transferId).toBe(out.id)
    expect(out.categoryId).toBe(category('Transfers'))
    expect(statuses((await review(rows)).rows)).toEqual(['imported'])
  })

  it.each([
    ['the half the file lists first', 0],
    ['the half the file lists second', 1],
  ])(
    'offers a transfer again when %s was deleted after importing it',
    async (_, deleted) => {
      await seedWallet()
      const rows = [
        transfer({ account: 'Banque', toAccount: 'Épargne', value: '-30' }),
        transfer({ account: 'Épargne', toAccount: 'Banque', value: '30' }),
      ]
      const imported = await importChecked(rows)
      await db
        .update(schema.records)
        .set({ deleted: true })
        .where(eq(schema.records.id, imported.rows[0]!.records[deleted]!.id))

      expect(statuses((await review(rows)).rows)).toEqual(['deleted'])
    },
  )

  it('creates the other account of a transfer at one unit for one', async () => {
    await seedWallet()
    await importChecked([
      transfer({ account: 'Banque', toAccount: 'Espèces', value: '-5' }),
    ])

    expect(
      (await storedRecords()).map((record) => Number(record.value)).sort(),
    ).toEqual([-5, 5])
  })
})
