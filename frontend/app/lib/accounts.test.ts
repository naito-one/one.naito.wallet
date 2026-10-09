import { asc, eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { accountBalanceAt, writeAccount, writeAccountBalance } from './accounts'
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
    expect(balance).toBe('0.0000')
  })

  it('sums the live records dated at or before the moment', async () => {
    await wallet()
    await record(GROCERIES_CATEGORY, '20.5000', JANUARY)
    await record(GROCERIES_CATEGORY, '-0.2500', MARCH)
    await record(GROCERIES_CATEGORY, '1000.0000', JUNE)
    await record(GROCERIES_CATEGORY, '7.0000', JANUARY, true)
    const balance = await db.transaction((tx) =>
      accountBalanceAt(tx, ACCOUNT, MARCH),
    )
    expect(balance).toBe('20.2500')
  })
})

describe('stating what an account holds', () => {
  it('books one adjustment on an account holding no records', async () => {
    await wallet()
    await setBalance('150.0000', MARCH)
    expect(await records()).toMatchObject([
      {
        categoryId: ADJUSTMENTS_CATEGORY,
        value: '150.0000',
        datetime: MARCH,
      },
    ])
  })

  it('books the difference between what the account holds and what the user stated', async () => {
    await wallet()
    await record(GROCERIES_CATEGORY, '20.0000', JANUARY)
    await setBalance('150.0000', MARCH)
    expect(await records()).toMatchObject([
      { categoryId: GROCERIES_CATEGORY, value: '20.0000' },
      { categoryId: ADJUSTMENTS_CATEGORY, value: '130.0000', datetime: MARCH },
    ])
  })

  it('raises the newest adjustment rather than booking a second one', async () => {
    await wallet()
    const adjustment = await record(ADJUSTMENTS_CATEGORY, '100.0000', JANUARY)
    await setBalance('150.0000', MARCH)
    expect(await records()).toMatchObject([
      { id: adjustment, value: '150.0000', datetime: JANUARY },
    ])
  })

  it('books a new adjustment when an ordinary record is newer than the last one', async () => {
    await wallet()
    const adjustment = await record(ADJUSTMENTS_CATEGORY, '100.0000', JANUARY)
    await record(GROCERIES_CATEGORY, '-20.0000', MARCH)
    await setBalance('150.0000', JUNE)
    expect(await records()).toMatchObject([
      { id: adjustment, value: '100.0000' },
      { categoryId: GROCERIES_CATEGORY, value: '-20.0000' },
      { categoryId: ADJUSTMENTS_CATEGORY, value: '70.0000', datetime: JUNE },
    ])
  })

  it('leaves the records alone when the account already holds the amount', async () => {
    await wallet()
    const adjustment = await record(ADJUSTMENTS_CATEGORY, '100.0000', JANUARY)
    const [before] = await records()
    await setBalance('100.0000', MARCH)
    expect(await records()).toMatchObject([
      { id: adjustment, value: '100.0000', opTime: before!.opTime },
    ])
  })

  it('counts neither a record dated after the moment nor a deleted one', async () => {
    await wallet()
    await record(ADJUSTMENTS_CATEGORY, '100.0000', JUNE)
    await record(GROCERIES_CATEGORY, '-20.0000', JANUARY, true)
    await setBalance('150.0000', MARCH)
    expect(await records()).toMatchObject([
      { categoryId: GROCERIES_CATEGORY, deleted: true },
      { categoryId: ADJUSTMENTS_CATEGORY, value: '150.0000', datetime: MARCH },
      { categoryId: ADJUSTMENTS_CATEGORY, value: '100.0000', datetime: JUNE },
    ])
  })

  it('refuses an account this device does not hold', async () => {
    await wallet()
    await expect(
      db.transaction((tx) =>
        writeAccountBalance(
          tx,
          '00000000-0000-4000-8000-0000000000ff',
          '1.0000',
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
    await expect(setBalance('1.0000', MARCH)).rejects.toThrow()
  })

  it('refuses a wallet holding no adjustments category', async () => {
    await wallet()
    await db
      .update(schema.categories)
      .set({ deleted: true })
      .where(eq(schema.categories.id, ADJUSTMENTS_CATEGORY))
    await expect(setBalance('1.0000', MARCH)).rejects.toThrow()
    expect(await records()).toHaveLength(0)
  })
})

describe('two records sharing one datetime', () => {
  const EARLIER = new Date('2026-02-01T00:00:00.000Z')
  const LATER = new Date('2026-02-02T00:00:00.000Z')

  const read = (id: string) =>
    db.select().from(schema.records).where(eq(schema.records.id, id))

  it('are told apart by which of them was created last', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.0000',
      MARCH,
      false,
      { created: LATER },
    )
    await record(GROCERIES_CATEGORY, '-20.0000', MARCH, false, {
      created: EARLIER,
    })
    await setBalance('150.0000', MARCH)
    expect(await read(adjustment)).toMatchObject([{ value: '170.0000' }])
    expect(await records()).toHaveLength(2)
  })

  it('book a new adjustment when the record created last is an ordinary one', async () => {
    await wallet()
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.0000',
      MARCH,
      false,
      { created: EARLIER },
    )
    await record(GROCERIES_CATEGORY, '-20.0000', MARCH, false, {
      created: LATER,
    })
    await setBalance('150.0000', MARCH)
    expect(await read(adjustment)).toMatchObject([{ value: '100.0000' }])
    const booked = (await records()).filter(
      (row) => row.id !== adjustment && row.categoryId === ADJUSTMENTS_CATEGORY,
    )
    expect(booked).toMatchObject([{ value: '70.0000', datetime: MARCH }])
  })

  it('are told apart by their identifier when they were created at one moment too', async () => {
    await wallet()
    const created = EARLIER
    const adjustment = await record(
      ADJUSTMENTS_CATEGORY,
      '100.0000',
      MARCH,
      false,
      { created, id: '00000000-0000-4000-8000-0000000000f2' },
    )
    await record(GROCERIES_CATEGORY, '-20.0000', MARCH, false, {
      created,
      id: '00000000-0000-4000-8000-0000000000f1',
    })
    await setBalance('150.0000', MARCH)
    expect(await read(adjustment)).toMatchObject([{ value: '170.0000' }])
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
          { name: 'Wallet', color: '#000', currency: 'EUR' },
          { value: '150.0000', datetime: MARCH },
        ),
      ),
    ).rejects.toThrow()
    expect(await account()).toMatchObject([
      { name: 'Cash', color: '#fff', currency: 'CHF' },
    ])
  })

  it('leaves the records alone when the user stated no balance', async () => {
    await wallet()
    await record(ADJUSTMENTS_CATEGORY, '100.0000', JANUARY)
    await db.transaction((tx) =>
      writeAccount(
        tx,
        ACCOUNT,
        { name: 'Wallet', color: '#000', currency: 'EUR' },
        null,
      ),
    )
    expect(await account()).toMatchObject([{ name: 'Wallet' }])
    expect(await records()).toMatchObject([{ value: '100.0000' }])
  })
})
