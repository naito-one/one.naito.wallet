import { asc, eq, sql } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  accountBalanceAt,
  inMainCurrency,
  renameCurrency,
  writeAccount,
  writeAccountBalance,
} from './accounts'
import { ADJUSTMENTS } from './categories'
import type { Money } from './money'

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

const WALLET = '00000000-0000-4000-8000-000000000001'
const ACCOUNT = '00000000-0000-4000-8000-00000000000a'
const ADJUSTMENTS_CATEGORY = '00000000-0000-4000-8000-0000000000a1'
const GROCERIES_CATEGORY = '00000000-0000-4000-8000-0000000000a2'

const JANUARY = new Date('2026-01-01T00:00:00.000Z')
const MARCH = new Date('2026-03-01T00:00:00.000Z')
const JUNE = new Date('2026-06-01T00:00:00.000Z')

async function wallet() {
  await db.insert(schema.wallets).values({
    id: WALLET,
    name: 'Wallet',
    currency: 'CHF',
    rate: '2',
    idKey: new Uint8Array(32),
    created: new Date(),
  })
  await db.insert(schema.accounts).values({
    id: ACCOUNT,
    walletId: WALLET,
    name: 'Cash',
    color: '#fff',
    currency: 'CHF',
    created: new Date(),
  })
  await db.insert(schema.categories).values([
    {
      id: ADJUSTMENTS_CATEGORY,
      walletId: WALLET,
      name: 'Adjustments',
      color: '#fff',
      icon: 'x',
      key: ADJUSTMENTS,
    },
    {
      id: GROCERIES_CATEGORY,
      walletId: WALLET,
      name: 'Groceries',
      color: '#fff',
      icon: 'x',
      key: null,
    },
  ])
}

async function record(
  categoryId: string,
  value: Money,
  datetime: Date,
  deleted = false,
  identity: { id?: string; created?: Date } = {},
) {
  const id = identity.id ?? crypto.randomUUID()
  await db.insert(schema.records).values({
    id,
    accountId: ACCOUNT,
    categoryId,
    value,
    datetime,
    created: identity.created ?? new Date(),
    deleted,
  })
  return id
}

const records = () =>
  db
    .select()
    .from(schema.records)
    .where(eq(schema.records.accountId, ACCOUNT))
    .orderBy(asc(schema.records.datetime))

const setBalance = (target: Money, at: Date) =>
  db.transaction((tx) => writeAccountBalance(tx, ACCOUNT, target, at))

describe('the balance at a moment', () => {
  it('is zero for an account holding no records', async () => {
    await wallet()
    const balance = await db.transaction((tx) =>
      accountBalanceAt(tx, ACCOUNT, MARCH),
    )
    expect(balance).toBe('0.000000000000000000')
  })

  it('sums the live records dated at or before the moment', async () => {
    await wallet()
    await record(GROCERIES_CATEGORY, '20.500000000000000000', JANUARY)
    await record(GROCERIES_CATEGORY, '-0.250000000000000000', MARCH)
    await record(GROCERIES_CATEGORY, '1000.000000000000000000', JUNE)
    await record(GROCERIES_CATEGORY, '7.000000000000000000', JANUARY, true)
    const balance = await db.transaction((tx) =>
      accountBalanceAt(tx, ACCOUNT, MARCH),
    )
    expect(balance).toBe('20.250000000000000000')
  })
})

describe('setting the balance of an account', () => {
  it('books one adjustment on an account holding no records', async () => {
    await wallet()
    await setBalance('150.000000000000000000', MARCH)
    expect(await records()).toMatchObject([
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '150.000000000000000000',
        datetime: MARCH,
      },
    ])
  })

  it('books the difference between what the account holds and what the user stated', async () => {
    await wallet()
    await record(GROCERIES_CATEGORY, '20.000000000000000000', JANUARY)
    await setBalance('150.000000000000000000', MARCH)
    expect(await records()).toMatchObject([
      { categoryId: GROCERIES_CATEGORY, value: '20.000000000000000000' },
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '130.000000000000000000',
        datetime: MARCH,
      },
    ])
  })

  it('changes the newest adjustment rather than booking a second one', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      JANUARY,
    )
    await setBalance('150.000000000000000000', MARCH)
    expect(await records()).toMatchObject([
      { id: adjustment, value: '150.000000000000000000', datetime: JANUARY },
    ])
  })

  it('books a new adjustment when an ordinary record is newer than the last one', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      JANUARY,
    )
    await record(GROCERIES_CATEGORY, '-20.000000000000000000', MARCH)
    await setBalance('150.000000000000000000', JUNE)
    expect(await records()).toMatchObject([
      { id: adjustment, value: '100.000000000000000000' },
      { categoryId: GROCERIES_CATEGORY, value: '-20.000000000000000000' },
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '70.000000000000000000',
        datetime: JUNE,
      },
    ])
  })

  it('leaves the records alone when the account already holds the amount', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      JANUARY,
    )
    const [before] = await records()
    await setBalance('100.000000000000000000', MARCH)
    expect(await records()).toMatchObject([
      {
        id: adjustment,
        value: '100.000000000000000000',
        opTime: before!.opTime,
      },
    ])
  })

  it('counts neither a record dated after the moment nor a deleted one', async () => {
    await wallet()
    await record(ADJUSTMENTS_CATEGORY, '100.000000000000000000', JUNE)
    await record(GROCERIES_CATEGORY, '-20.000000000000000000', JANUARY, true)
    await setBalance('150.000000000000000000', MARCH)
    expect(await records()).toMatchObject([
      { categoryId: GROCERIES_CATEGORY, deleted: true },
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '150.000000000000000000',
        datetime: MARCH,
      },
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '100.000000000000000000',
        datetime: JUNE,
      },
    ])
  })

  it('refuses an account this device does not hold', async () => {
    await wallet()
    await expect(
      db.transaction((tx) =>
        writeAccountBalance(
          tx,
          '00000000-0000-4000-8000-0000000000ff',
          '1.000000000000000000',
          MARCH,
        ),
      ),
    ).rejects.toThrow()
  })

  it('refuses a deleted account', async () => {
    await wallet()
    await db
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, ACCOUNT))
    await expect(setBalance('1.000000000000000000', MARCH)).rejects.toThrow()
  })

  it('refuses a wallet holding no adjustments category', async () => {
    await wallet()
    await db
      .update(schema.categories)
      .set({ deleted: true })
      .where(eq(schema.categories.id, ADJUSTMENTS_CATEGORY))
    await expect(setBalance('1.000000000000000000', MARCH)).rejects.toThrow()
    expect(await records()).toHaveLength(0)
  })
})

describe('two records sharing one datetime', () => {
  const EARLIER = new Date('2026-02-01T00:00:00.000Z')
  const LATER = new Date('2026-02-02T00:00:00.000Z')

  const read = (id: string) =>
    db.select().from(schema.records).where(eq(schema.records.id, id))

  it('are ordered by which one was created last', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      MARCH,
      false,
      { created: LATER },
    )
    await record(GROCERIES_CATEGORY, '-20.000000000000000000', MARCH, false, {
      created: EARLIER,
    })
    await setBalance('150.000000000000000000', MARCH)
    expect(await read(adjustment)).toMatchObject([
      { value: '170.000000000000000000' },
    ])
    expect(await records()).toHaveLength(2)
  })

  it('book a new adjustment when the record created last is an ordinary one', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      MARCH,
      false,
      { created: EARLIER },
    )
    await record(GROCERIES_CATEGORY, '-20.000000000000000000', MARCH, false, {
      created: LATER,
    })
    await setBalance('150.000000000000000000', MARCH)
    expect(await read(adjustment)).toMatchObject([
      { value: '100.000000000000000000' },
    ])
    const booked = (await records()).filter(
      (row) => row.id !== adjustment && row.categoryId === ADJUSTMENTS_CATEGORY,
    )
    expect(booked).toMatchObject([
      { value: '70.000000000000000000', datetime: MARCH },
    ])
  })

  it('are ordered by id when they were also created at the same moment', async () => {
    await wallet()
    const created = EARLIER
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.000000000000000000',
      MARCH,
      false,
      { created, id: '00000000-0000-4000-8000-0000000000f2' },
    )
    await record(GROCERIES_CATEGORY, '-20.000000000000000000', MARCH, false, {
      created,
      id: '00000000-0000-4000-8000-0000000000f1',
    })
    await setBalance('150.000000000000000000', MARCH)
    expect(await read(adjustment)).toMatchObject([
      { value: '170.000000000000000000' },
    ])
    expect(await records()).toHaveLength(2)
  })
})

describe('editing an account', () => {
  const account = () =>
    db.select().from(schema.accounts).where(eq(schema.accounts.id, ACCOUNT))

  it("rolls the account's own values back when the balance cannot be booked", async () => {
    await wallet()
    await db
      .update(schema.categories)
      .set({ deleted: true })
      .where(eq(schema.categories.id, ADJUSTMENTS_CATEGORY))
    await expect(
      db.transaction((tx) =>
        writeAccount(
          tx,
          ACCOUNT,
          {
            name: 'Wallet',
            color: '#000',
            currency: 'EUR',
            rate: 1,
            decimals: 2,
          },
          { value: '150.000000000000000000', datetime: MARCH },
        ),
      ),
    ).rejects.toThrow()
    expect(await account()).toMatchObject([
      { name: 'Cash', color: '#fff', currency: 'CHF' },
    ])
  })

  it('leaves the records alone when the user stated no balance', async () => {
    await wallet()
    await record(ADJUSTMENTS_CATEGORY, '100.000000000000000000', JANUARY)
    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        {
          name: 'Wallet',
          color: '#000',
          currency: 'EUR',
          rate: 1,
          decimals: 2,
        },
        null,
      ),
    )
    expect(await account()).toMatchObject([{ name: 'Wallet' }])
    expect(await records()).toMatchObject([{ value: '100.000000000000000000' }])
  })
})

describe('the rate of an account', () => {
  const OTHER = '00000000-0000-4000-8000-00000000000b'
  const ELSEWHERE = '00000000-0000-4000-8000-00000000000c'

  it('is shared by every account of its currency in the wallet', async () => {
    await wallet()
    await db.insert(schema.accounts).values([
      {
        id: OTHER,
        walletId: WALLET,
        name: 'Euro',
        color: '#fff',
        currency: 'EUR',
        created: new Date(),
      },
      {
        id: ELSEWHERE,
        walletId: '00000000-0000-4000-8000-000000000002',
        name: 'Euro',
        color: '#fff',
        currency: 'EUR',
        created: new Date(),
      },
    ])

    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        {
          name: 'Cash',
          color: '#fff',
          currency: 'EUR',
          rate: 1.5,
          decimals: 2,
        },
        null,
      ),
    )

    const rates = await db
      .select({ id: schema.accounts.id, rate: schema.accounts.rate })
      .from(schema.accounts)
    expect(
      Object.fromEntries(rates.map((row) => [row.id, Number(row.rate)])),
    ).toEqual({ [ACCOUNT]: 3, [OTHER]: 3, [ELSEWHERE]: 1 })
  })

  it('leaves the other accounts of its currency untouched when it does not change', async () => {
    await wallet()
    await db.insert(schema.accounts).values({
      id: OTHER,
      walletId: WALLET,
      name: 'Euro',
      color: '#fff',
      currency: 'EUR',
      rate: '3',
      created: new Date(),
    })
    const other = () =>
      db
        .select({ opTime: schema.accounts.opTime })
        .from(schema.accounts)
        .where(eq(schema.accounts.id, OTHER))
    const [before] = await other()

    // the form shows the shared rate with 12 significant digits, so it writes it back with float noise
    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        {
          name: 'Cash',
          color: '#fff',
          currency: 'EUR',
          rate: 1.50000000000001,
          decimals: 2,
        },
        null,
      ),
    )

    expect(await other()).toEqual([before])
  })

  it('does not count for an account in the main currency', async () => {
    await wallet()

    const [row] = await db
      .select({ value: inMainCurrency(sql`100`) })
      .from(schema.accounts)
      .innerJoin(
        schema.wallets,
        eq(schema.wallets.id, schema.accounts.walletId),
      )
      .where(eq(schema.accounts.id, ACCOUNT))

    expect(row?.value).toBe('100.000000000000000000')
  })
})

describe('the decimals of an account', () => {
  const OTHER = '00000000-0000-4000-8000-00000000000b'

  const decimals = async () =>
    Object.fromEntries(
      (
        await db
          .select({
            id: schema.accounts.id,
            decimals: schema.accounts.decimals,
          })
          .from(schema.accounts)
      ).map((row) => [row.id, row.decimals]),
    )

  it('are shared by every account of its currency in the wallet', async () => {
    await wallet()
    await db.insert(schema.accounts).values({
      id: OTHER,
      walletId: WALLET,
      name: 'Bitcoin',
      color: '#fff',
      currency: 'BTC',
      created: new Date(),
    })

    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        { name: 'Cold', color: '#fff', currency: 'BTC', rate: 1, decimals: 8 },
        null,
      ),
    )

    expect(await decimals()).toEqual({ [ACCOUNT]: 8, [OTHER]: 8 })
  })

  it('are the decimals of the wallet for an account in the main currency', async () => {
    await wallet()

    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        { name: 'Cash', color: '#fff', currency: 'CHF', rate: 1, decimals: 0 },
        null,
      ),
    )

    const [row] = await db
      .select({ decimals: schema.wallets.decimals })
      .from(schema.wallets)
    expect(row?.decimals).toBe(0)
    expect(await decimals()).toEqual({ [ACCOUNT]: 0 })
  })
})

describe('renaming a currency', () => {
  const OTHER = '00000000-0000-4000-8000-00000000000b'
  const DELETED = '00000000-0000-4000-8000-00000000000c'

  const currencies = async () =>
    Object.fromEntries(
      (
        await db
          .select({
            id: schema.accounts.id,
            currency: schema.accounts.currency,
            decimals: schema.accounts.decimals,
          })
          .from(schema.accounts)
      ).map((row) => [row.id, [row.currency, row.decimals]]),
    )

  it('moves every account of the wallet in that currency to the new name, with the decimals the form saves', async () => {
    await wallet()
    await db.insert(schema.accounts).values([
      {
        id: OTHER,
        walletId: WALLET,
        name: 'Miles',
        color: '#fff',
        currency: 'pts',
        created: new Date(),
      },
      {
        id: DELETED,
        walletId: WALLET,
        name: 'Old miles',
        color: '#fff',
        currency: 'pts',
        created: new Date(),
        deleted: true,
      },
    ])

    await db.transaction(async (tx) => {
      await renameCurrency(tx, WALLET, 'pts', 'Points')
      await writeAccount(
        tx,
        ACCOUNT,
        {
          name: 'Card',
          color: '#fff',
          currency: 'Points',
          rate: 1,
          decimals: 1,
        },
        null,
      )
    })

    expect(await currencies()).toEqual({
      [ACCOUNT]: ['Points', 1],
      [OTHER]: ['Points', 1],
      [DELETED]: ['pts', 2],
    })
  })

  it("renames the wallet's main currency when it is that currency", async () => {
    await wallet()

    await db.transaction((tx) => renameCurrency(tx, WALLET, 'CHF', 'Franc'))

    const [row] = await db
      .select({ currency: schema.wallets.currency })
      .from(schema.wallets)
    expect(row?.currency).toBe('Franc')
    expect(await currencies()).toEqual({ [ACCOUNT]: ['Franc', 2] })
  })
})
