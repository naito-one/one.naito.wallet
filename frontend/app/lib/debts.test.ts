import { asc, eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { accountBalanceAt } from './accounts'
import { ADJUSTMENTS, DEBTS_PAID, DEBTS_RECEIVED } from './categories'
import { insertDebtWithRecord, linkDebt, type DebtRecordInput } from './debts'
import { insertRecord, writeRecord } from './records'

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
const GROCERIES = '00000000-0000-4000-8000-0000000000a1'

const MARCH = new Date('2026-03-01T00:00:00.000Z')

async function wallet() {
  await db.insert(schema.accounts).values({
    id: ACCOUNT,
    walletId: WALLET,
    name: 'Cash',
    color: '#fff',
    currency: 'CHF',
    created: new Date(),
  })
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

const lent: DebtRecordInput = {
  accountId: ACCOUNT,
  labelIds: [],
  value: '-100.000000000000000000',
  description: null,
  datetime: MARCH,
}

const balance = (at: Date) =>
  db.transaction((tx) => accountBalanceAt(tx, ACCOUNT, at))

const debtBalance = async (debtId: string) => {
  const rows = await db
    .select({ value: schema.records.value })
    .from(schema.records)
    .where(eq(schema.records.debtId, debtId))
  return rows.reduce((sum, row) => sum + Number(row.value), 0)
}

describe('creating a debt with its first record', () => {
  it('changes the balance of the account when the balance does not count the debt yet', async () => {
    await wallet()
    const debtId = await db.transaction((tx) =>
      insertDebtWithRecord(
        tx,
        WALLET,
        { payee: 'Alice', description: null },
        lent,
        false,
      ),
    )

    expect(Number(await balance(MARCH))).toBe(-100)
    expect(await debtBalance(debtId)).toBe(-100)
  })

  it('leaves the balance of the account unchanged from the debt on when the balance already counts it', async () => {
    await wallet()
    const debtId = await db.transaction((tx) =>
      insertDebtWithRecord(
        tx,
        WALLET,
        { payee: 'Alice', description: null },
        lent,
        true,
      ),
    )

    expect(Number(await balance(MARCH))).toBe(0)
    expect(await debtBalance(debtId)).toBe(-100)

    const rows = await db
      .select({
        debtId: schema.records.debtId,
        payee: schema.records.payee,
        key: schema.categories.key,
      })
      .from(schema.records)
      .innerJoin(
        schema.categories,
        eq(schema.categories.id, schema.records.categoryId),
      )
      .orderBy(asc(schema.records.datetime))
    // the adjustment comes before the debt's record. It carries the debt's payee, so the user can tell where it comes from
    expect(rows).toEqual([
      { debtId: null, payee: 'Alice', key: ADJUSTMENTS },
      { debtId, payee: 'Alice', key: DEBTS_PAID },
    ])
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
