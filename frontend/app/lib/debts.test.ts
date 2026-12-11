import { and, eq, not } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { accountBalanceAt } from './accounts'
import { ADJUSTMENTS, DEBTS_PAID, DEBTS_RECEIVED } from './categories'
import {
  insertDebt,
  linkDebt,
  myPart,
  sharesError,
  writeDebtClosed,
} from './debts'
import type { Money } from './money'
import { insertPlanned, type PlannedInput } from './planned'
import { insertRecord, removeRecord, writeRecord } from './records'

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
const SAVINGS = '00000000-0000-4000-8000-00000000000b'
const GROCERIES = '00000000-0000-4000-8000-0000000000a1'

const MARCH = new Date('2026-03-01T00:00:00.000Z')
const APRIL = new Date('2026-04-01T00:00:00.000Z')

async function wallet() {
  await db.insert(schema.accounts).values(
    [ACCOUNT, SAVINGS].map((id) => ({
      id,
      walletId: WALLET,
      name: id,
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })),
  )
  await db.insert(schema.categories).values(
    [
      [ADJUSTMENTS, crypto.randomUUID()],
      [DEBTS_PAID, crypto.randomUUID()],
      [DEBTS_RECEIVED, crypto.randomUUID()],
      [null, GROCERIES],
    ].map(([key, id]) => ({
      id: id!,
      walletId: WALLET,
      name: key ?? 'Groceries',
      color: '#fff',
      icon: 'x',
      key,
    })),
  )
}

async function debt(payee: string) {
  return db.transaction((tx) =>
    insertDebt(tx, WALLET, { payee, description: null }),
  )
}

async function readRecord(id: string) {
  const [record] = await db
    .select()
    .from(schema.records)
    .where(eq(schema.records.id, id))
  return record!
}

const plannedOn = (debtId: string | null): PlannedInput => ({
  accountId: ACCOUNT,
  toAccountId: null,
  categoryId: null,
  debtId,
  labelIds: [],
  value: '0',
  payee: null,
  description: 'Monthly',
  startDate: APRIL,
  recurrenceRule: 'FREQ=MONTHLY',
  autoValidate: false,
})

const balance = (at: Date) =>
  db.transaction((tx) => accountBalanceAt(tx, ACCOUNT, at))

const debtBalance = async (debtId: string) => {
  const rows = await db
    .select({ value: schema.records.value })
    .from(schema.records)
    .where(and(eq(schema.records.debtId, debtId), not(schema.records.deleted)))
  return rows.reduce((sum, row) => sum + Number(row.value), 0)
}

describe('sharing a record with debts', () => {
  const restaurant = (value: Money) => ({
    accountId: ACCOUNT,
    categoryId: GROCERIES,
    labelIds: [],
    value,
    payee: null,
    description: 'Dinner',
    datetime: MARCH,
  })

  const categoryTotal = async (categoryId: string) => {
    const rows = await db
      .select({ value: schema.records.value })
      .from(schema.records)
      .where(
        and(
          eq(schema.records.categoryId, categoryId),
          not(schema.records.deleted),
        ),
      )
    return rows.reduce((sum, row) => sum + Number(row.value), 0)
  }

  async function split(
    total: Money,
    shares: { debtId: string; value: Money }[],
  ) {
    return db.transaction((tx) =>
      insertRecord(
        tx,
        restaurant(
          myPart(
            total,
            shares.map((share) => share.value),
          ),
        ),
        {
          shares,
        },
      ),
    )
  }

  it('takes the shares owed to me out of the record, so the account still pays the whole bill', async () => {
    await wallet()
    const leo = await debt('Leo')
    const anya = await debt('Anya')

    await split('-90', [
      { debtId: leo, value: '-30' },
      { debtId: anya, value: '-30' },
    ])

    expect(Number(await balance(MARCH))).toBe(-90)
    expect(await categoryTotal(GROCERIES)).toBe(-30)
    expect(await debtBalance(leo)).toBe(-30)
    expect(await debtBalance(anya)).toBe(-30)
  })

  it('adds the share I owe beside the record, so the account pays only what left it', async () => {
    await wallet()
    const office = await debt('Fines office')

    await split('-300', [{ debtId: office, value: '250' }])

    expect(Number(await balance(MARCH))).toBe(-50)
    expect(await categoryTotal(GROCERIES)).toBe(-300)
    expect(await debtBalance(office)).toBe(250)
  })

  it("books each share on its debt under the debt's person, with the account, date and description of its record", async () => {
    await wallet()
    const leo = await debt('Leo')

    const recordId = await split('-90', [{ debtId: leo, value: '-30' }])

    const [share] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.debtId, leo))
    expect(share).toMatchObject({
      shareOf: recordId,
      accountId: ACCOUNT,
      datetime: MARCH,
      payee: 'Leo',
      description: 'Dinner',
    })
  })

  it('moves the shares along when their record changes account, date or description', async () => {
    await wallet()
    const leo = await debt('Leo')
    const recordId = await split('-90', [{ debtId: leo, value: '-30' }])
    const record = await readRecord(recordId)

    await db.transaction((tx) =>
      writeRecord(tx, record, {
        ...restaurant('-60'),
        accountId: SAVINGS,
        description: 'Pizza',
        datetime: APRIL,
      }),
    )

    const [share] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.debtId, leo))
    expect(share).toMatchObject({
      accountId: SAVINGS,
      datetime: APRIL,
      description: 'Pizza',
      value: '-30.000000000000000000',
    })
  })

  it('keeps exactly the shares an edit gives', async () => {
    await wallet()
    const leo = await debt('Leo')
    const anya = await debt('Anya')
    const bob = await debt('Bob')
    const recordId = await split('-90', [
      { debtId: leo, value: '-30' },
      { debtId: anya, value: '-30' },
    ])

    const record = await readRecord(recordId)
    await db.transaction((tx) =>
      writeRecord(tx, record, restaurant('-40'), {
        shares: [
          { debtId: anya, value: '-20' },
          { debtId: bob, value: '-30' },
        ],
      }),
    )

    expect(await debtBalance(leo)).toBe(0)
    expect(await debtBalance(anya)).toBe(-20)
    expect(await debtBalance(bob)).toBe(-30)
    expect(Number(await balance(MARCH))).toBe(-90)
  })

  it('keeps one share per debt when another device added the same person', async () => {
    await wallet()
    const leo = await debt('Leo')
    const recordId = await split('-90', [{ debtId: leo, value: '-30' }])
    await db.transaction((tx) =>
      insertRecord(tx, restaurant('-30'), { debtId: leo, shareOf: recordId }),
    )

    const record = await readRecord(recordId)
    await db.transaction((tx) =>
      writeRecord(tx, record, restaurant('-60'), {
        shares: [{ debtId: leo, value: '-30' }],
      }),
    )

    expect(await debtBalance(leo)).toBe(-30)
  })

  it('deletes the shares with their record', async () => {
    await wallet()
    const leo = await debt('Leo')
    const recordId = await split('-90', [{ debtId: leo, value: '-30' }])

    const record = await readRecord(recordId)
    await db.transaction((tx) => removeRecord(tx, record))

    expect(await debtBalance(leo)).toBe(0)
    expect(Number(await balance(MARCH))).toBe(0)
  })

  it('refuses shares that leave me no part, or that paid more than the whole amount', () => {
    expect(sharesError('-90', ['-30', '-30'])).toBeNull()
    expect(sharesError('-90', ['-60', '-30'])).toBe('owedTooMuch')
    expect(sharesError('-90', ['90'])).toBeNull()
    expect(sharesError('-90', ['60', '40'])).toBe('paidTooMuch')
  })
})

describe('forgiving a debt', () => {
  it('deletes its planned repayments and gives its planned shares back to the payer', async () => {
    await wallet()
    const leo = await debt('Leo')
    const roommate = await debt('Roommate')
    const { repayment, netflix } = await db.transaction(async (tx) => ({
      repayment: await insertPlanned(tx, {
        ...plannedOn(leo),
        value: '50',
      }),
      netflix: await insertPlanned(tx, {
        ...plannedOn(null),
        categoryId: GROCERIES,
        value: '-10',
        shares: [{ debtId: roommate, value: '-10' }],
      }),
    }))

    await db.transaction(async (tx) => {
      await writeDebtClosed(tx, leo, true)
      await writeDebtClosed(tx, roommate, true)
    })

    const rows = await db
      .select({
        id: schema.planned.id,
        deleted: schema.planned.deleted,
        value: schema.planned.value,
      })
      .from(schema.planned)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: repayment, deleted: true, value: '50.000000000000000000' },
        { id: netflix, deleted: false, value: '-20.000000000000000000' },
      ]),
    )
    const shares = await db
      .select({ deleted: schema.plannedShares.deleted })
      .from(schema.plannedShares)
    expect(shares).toEqual([{ deleted: true }])
  })
})

describe('linking a debt while editing', () => {
  it('books an existing record on a new debt', async () => {
    await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, {
        accountId: ACCOUNT,
        categoryId: GROCERIES,
        labelIds: [],
        value: '-30.000000000000000000',
        payee: 'Bob',
        description: null,
        datetime: MARCH,
      }),
    )
    const [record] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.id, recordId))

    const debtId = await db.transaction(async (tx) => {
      const debtId = await linkDebt(tx, WALLET, {
        payee: 'Bob',
        description: null,
      })
      await writeRecord(
        tx,
        record!,
        {
          accountId: ACCOUNT,
          categoryId: GROCERIES,
          labelIds: [],
          value: '-30.000000000000000000',
          payee: 'Bob',
          description: null,
          datetime: MARCH,
        },
        { debtId },
      )
      return debtId
    })

    const [debt] = await db
      .select()
      .from(schema.debts)
      .where(eq(schema.debts.id, debtId!))
    expect(debt?.payee).toBe('Bob')
    expect(await debtBalance(debtId!)).toBe(-30)
    const [booked] = await db
      .select({ key: schema.categories.key })
      .from(schema.records)
      .innerJoin(
        schema.categories,
        eq(schema.categories.id, schema.records.categoryId),
      )
    expect(booked?.key).toBe(DEBTS_PAID)
  })
})
