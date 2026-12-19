import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { ADJUSTMENTS, TRANSFERS } from './categories'
import { insertPlanned } from './planned'
import {
  insertRecord,
  insertTransfer,
  moveSamePayee,
  removeRecord,
  writeRecord,
  type RecordInput,
} from './records'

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
const HERE = '00000000-0000-4000-8000-00000000000a'
const THERE = '00000000-0000-4000-8000-00000000000b'
// one EUR is worth two CHF
const ABROAD = '00000000-0000-4000-8000-00000000000c'

async function wallet() {
  await db.insert(schema.wallets).values({
    id: WALLET,
    name: 'Wallet',
    currency: 'CHF',
    idKey: new Uint8Array(32),
    created: new Date(),
  })
  await db.insert(schema.accounts).values(
    [HERE, THERE].map((id) => ({
      id,
      walletId: WALLET,
      name: id,
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })),
  )
  await db.insert(schema.accounts).values({
    id: ABROAD,
    walletId: WALLET,
    name: 'Euro',
    color: '#fff',
    currency: 'EUR',
    rate: '2',
    created: new Date(),
  })
  const transfers = crypto.randomUUID()
  const groceries = crypto.randomUUID()
  await db.insert(schema.categories).values([
    {
      id: transfers,
      walletId: WALLET,
      name: 'Transfers',
      color: '#fff',
      icon: 'x',
      key: TRANSFERS,
    },
    {
      id: groceries,
      walletId: WALLET,
      name: 'Groceries',
      color: '#fff',
      icon: 'x',
      key: null,
    },
  ])
  return { transfers, groceries }
}

const input = (overrides: Partial<RecordInput> = {}): RecordInput => ({
  accountId: HERE,
  categoryId: '',
  labelIds: [],
  value: '20.000000000000000000',
  payee: null,
  description: null,
  datetime: new Date('2026-03-01T00:00:00.000Z'),
  ...overrides,
})

const read = (id: string) =>
  db
    .select()
    .from(schema.records)
    .where(eq(schema.records.id, id))
    .then((rows) => rows[0])

/**
 * Insert two records pointing at each other, as `insertTransfer` does
 */
async function paired(transfers: string) {
  return db.transaction(async (tx) => {
    const from = await insertRecord(
      tx,
      input({ categoryId: transfers, value: '-20.000000000000000000' }),
    )
    const to = await insertRecord(
      tx,
      input({ categoryId: transfers, accountId: THERE }),
      { transferId: from },
    )
    await tx
      .update(schema.records)
      .set({ transferId: to })
      .where(eq(schema.records.id, from))
    return { from, to }
  })
}

describe('an outside transfer', () => {
  it('is one record under the transfers category with nothing to pair with', async () => {
    const { transfers } = await wallet()

    const id = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
      ),
    )

    const stored = await read(id)
    expect(stored?.categoryId).toBe(transfers)
    expect(stored?.transferId).toBeNull()
    expect(await db.select().from(schema.records)).toHaveLength(1)
  })

  it('is edited alone', async () => {
    const { transfers, groceries } = await wallet()
    const outside = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )
    const other = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: groceries, value: '-5.000000000000000000' }),
      ),
    )

    const stored = (await read(outside))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-99.000000000000000000' }),
      ),
    )

    expect((await read(outside))?.value).toBe('-99.000000000000000000')
    expect((await read(other))?.value).toBe('-5.000000000000000000')
  })

  it('is deleted alone', async () => {
    const { transfers, groceries } = await wallet()
    const outside = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )
    const other = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries })),
    )

    const stored = (await read(outside))!
    await db.transaction((tx) => removeRecord(tx, stored))

    expect((await read(outside))?.deleted).toBe(true)
    expect((await read(other))?.deleted).toBe(false)
  })
})

describe('a transfer between two accounts', () => {
  it('applies an edit to its other half, with the opposite amount', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, {
        ...input({ categoryId: transfers }),
        value: '-77.000000000000000000',
      }),
    )

    expect((await read(from))?.value).toBe('-77.000000000000000000')
    expect((await read(to))?.value).toBe('77.000000000000000000')
  })

  it('deletes both halves together', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) => removeRecord(tx, stored))

    expect((await read(from))?.deleted).toBe(true)
    expect((await read(to))?.deleted).toBe(true)
  })

  it('does not apply an edit across a one-sided link', async () => {
    // an import holding only one of the two accounts gives a one-sided link
    const { transfers } = await wallet()
    const one = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )
    const lonely = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers, accountId: THERE }), {
        transferId: one,
      }),
    )

    const stored = (await read(lonely))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, {
        ...input({ categoryId: transfers }),
        value: '-77.000000000000000000',
      }),
    )

    expect((await read(lonely))?.value).toBe('-77.000000000000000000')
    expect((await read(one))?.value).toBe('20.000000000000000000')
  })
})

describe('a transfer between accounts of different currencies', () => {
  it('stores the amount the user gave the other half', async () => {
    const { transfers } = await wallet()
    const from = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-100.000000000000000000' }),
        ABROAD,
        { toValue: '45.000000000000000000' },
      ),
    )

    expect((await read((await read(from))!.transferId!))?.value).toBe(
      '45.000000000000000000',
    )
  })

  it("converts the other half at the accounts' rates when the caller gives no amount for it", async () => {
    const { transfers } = await wallet()
    const from = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-100.000000000000000000' }),
        ABROAD,
      ),
    )

    expect((await read((await read(from))!.transferId!))?.value).toBe(
      '50.000000000000000000',
    )
  })

  it('rounds the converted half to the decimals of its account', async () => {
    const { transfers } = await wallet()
    const from = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-1.0123' }),
        ABROAD,
      ),
    )
    await db
      .update(schema.accounts)
      .set({ decimals: 3 })
      .where(eq(schema.accounts.id, ABROAD))
    const precise = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-1.0123' }),
        ABROAD,
      ),
    )

    const otherHalf = async (id: string) =>
      (await read((await read(id))!.transferId!))?.value
    expect(await otherHalf(from)).toBe('0.510000000000000000')
    expect(await otherHalf(precise)).toBe('0.506000000000000000')
  })

  it('writes the amount the user gave the other half when the transfer is edited', async () => {
    const { transfers } = await wallet()
    const from = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-100.000000000000000000' }),
        ABROAD,
        { toValue: '45.000000000000000000' },
      ),
    )

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({
          categoryId: transfers,
          value: '-90.000000000000000000',
          description: 'x',
        }),
        { toValue: '44.000000000000000000' },
      ),
    )

    const to = (await read(stored.transferId!))!
    expect(to).toMatchObject({
      value: '44.000000000000000000',
      description: 'x',
    })
  })

  it('writes the amount the user gave the other half when an ordinary record becomes a transfer', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: groceries, value: '-100.000000000000000000' }),
      ),
    )

    const stored = (await read(id))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-100.000000000000000000' }),
        { toAccountId: ABROAD, toValue: '47.000000000000000000' },
      ),
    )

    const to = (await read((await read(id))!.transferId!))!
    expect(to).toMatchObject({
      accountId: ABROAD,
      value: '47.000000000000000000',
    })
  })
})

describe('changing whether a record is a transfer', () => {
  it('writes the other half when an ordinary record becomes a transfer', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: groceries, value: '-20.000000000000000000' }),
      ),
    )

    const stored = (await read(id))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
        {
          toAccountId: THERE,
        },
      ),
    )

    const from = (await read(id))!
    const to = (await read(from.transferId!))!
    expect(from.categoryId).toBe(transfers)
    expect(to).toMatchObject({
      accountId: THERE,
      categoryId: transfers,
      value: '20.000000000000000000',
      transferId: id,
    })
  })

  it("files the record under the wallet's transfers category when it becomes a transfer", async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: groceries, value: '-20.000000000000000000' }),
      ),
    )

    const stored = (await read(id))!
    // the expense's category. A transfer can't keep it
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: groceries, value: '-20.000000000000000000' }),
        { toAccountId: THERE },
      ),
    )

    const from = (await read(id))!
    expect(from.categoryId).toBe(transfers)
    expect((await read(from.transferId!))?.categoryId).toBe(transfers)
  })

  it('keeps the transfers category a transfer already carries', async () => {
    const { transfers, groceries } = await wallet()
    const second = crypto.randomUUID()
    await db.insert(schema.categories).values({
      id: second,
      walletId: WALLET,
      name: 'Transfers, from another device',
      color: '#fff',
      icon: 'x',
      key: TRANSFERS,
    })
    const { from } = await paired(second)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: groceries, value: '-20.000000000000000000' }),
        { toAccountId: THERE },
      ),
    )

    expect((await read(from))?.categoryId).toBe(second)
    expect(transfers).not.toBe(second)
  })

  it('sends the money to the newly picked account when a transfer is moved', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
        {
          toAccountId: HERE,
        },
      ),
    )

    expect((await read(from))?.transferId).toBe(to)
    expect((await read(to))?.accountId).toBe(HERE)
    expect(await db.select().from(schema.records)).toHaveLength(2)
  })

  it('takes the other half away when a transfer becomes an ordinary record', async () => {
    const { transfers, groceries } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: groceries, value: '-20.000000000000000000' }),
        {
          toAccountId: null,
        },
      ),
    )

    expect(await read(from)).toMatchObject({
      categoryId: groceries,
      transferId: null,
      deleted: false,
    })
    expect((await read(to))?.deleted).toBe(true)
  })

  it('writes a half of its own for a transfer whose counterpart this device does not hold', async () => {
    const { transfers } = await wallet()
    const one = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )
    const lonely = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers, accountId: THERE }), {
        transferId: one,
      }),
    )

    const stored = (await read(lonely))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, accountId: THERE }),
        {
          toAccountId: HERE,
        },
      ),
    )

    const half = (await read(lonely))!
    expect(half.transferId).not.toBe(one)
    expect((await read(half.transferId!))?.transferId).toBe(lonely)
    // the record the link pointed at belongs to another transfer, so we leave it alone
    expect((await read(one))?.transferId).toBeNull()
  })

  it('keeps the pairing of a record when the edit leaves it out', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-77.000000000000000000' }),
      ),
    )

    expect((await read(from))?.transferId).toBe(to)
    expect((await read(to))?.accountId).toBe(THERE)
  })

  it('refuses to put a record on a debt and a transfer at once', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )

    const stored = (await read(id))!
    await expect(
      db.transaction((tx) =>
        writeRecord(tx, stored, input({ categoryId: transfers }), {
          debtId: WALLET,
          toAccountId: THERE,
        }),
      ),
    ).rejects.toThrow()
  })
})

describe('moving the records of a payee', () => {
  async function category(name: string, key: string | null = null) {
    const id = crypto.randomUUID()
    await db
      .insert(schema.categories)
      .values({ id, walletId: WALLET, name, color: '#fff', icon: 'x', key })
    return id
  }

  const add = (overrides: Partial<RecordInput>) =>
    db.transaction((tx) => insertRecord(tx, input(overrides)))

  const categoryOf = async (id: string) => (await read(id))?.categoryId

  it('moves the other records of the payee going the same way, whatever the case and accents', async () => {
    const { groceries } = await wallet()
    const others = await category('Others')
    const edited = await add({
      payee: 'Café Zürich',
      categoryId: groceries,
      value: '-4.000000000000000000',
    })
    const same = await add({
      payee: 'CAFE  zurich',
      categoryId: others,
      value: '-3.000000000000000000',
    })
    const described = await add({
      description: 'cafe-zurich',
      categoryId: others,
      value: '-2.000000000000000000',
    })
    const incoming = await add({
      payee: 'Cafe Zurich',
      categoryId: others,
      value: '5.000000000000000000',
    })
    const elsewhere = await add({
      payee: 'Cafe Lausanne',
      categoryId: others,
      value: '-3.000000000000000000',
    })

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'records', id: edited }, groceries),
    )

    expect(moved).toBe(2)
    expect(await categoryOf(same)).toBe(groceries)
    expect(await categoryOf(described)).toBe(groceries)
    expect(await categoryOf(incoming)).toBe(others)
    expect(await categoryOf(elsewhere)).toBe(others)
  })

  it('moves the planned payments of the payee going the same way', async () => {
    const { groceries } = await wallet()
    const others = await category('Others')
    const edited = await add({
      payee: 'Netflix',
      categoryId: groceries,
      value: '-15.900000000000000000',
    })
    const plan = (value: string) =>
      db.transaction((tx) =>
        insertPlanned(tx, {
          accountId: HERE,
          toAccountId: null,
          categoryId: others,
          debtId: null,
          labelIds: [],
          value,
          payee: 'NETFLIX',
          description: null,
          startDate: new Date(2026, 0, 1),
          recurrenceRule: 'FREQ=MONTHLY',
          autoValidate: false,
        }),
      )
    const same = await plan('-15.90')
    const incoming = await plan('15.90')

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'records', id: edited }, groceries),
    )

    const planned = await db.select().from(schema.planned)
    const categoryOfPlanned = (id: string) =>
      planned.find((one) => one.id === id)?.categoryId
    expect(moved).toBe(1)
    expect(categoryOfPlanned(same)).toBe(groceries)
    expect(categoryOfPlanned(incoming)).toBe(others)
  })

  it('moves the records of the payee of a planned payment the user gave a category', async () => {
    const { groceries } = await wallet()
    const others = await category('Others')
    const record = await add({
      payee: 'Netflix',
      categoryId: others,
      value: '-15.900000000000000000',
    })
    const planned = await db.transaction((tx) =>
      insertPlanned(tx, {
        accountId: HERE,
        toAccountId: null,
        categoryId: groceries,
        debtId: null,
        labelIds: [],
        value: '-15.90',
        payee: 'Netflix',
        description: null,
        startDate: new Date(2026, 0, 1),
        recurrenceRule: 'FREQ=MONTHLY',
        autoValidate: false,
      }),
    )

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'planned', id: planned }, groceries),
    )

    expect(moved).toBe(1)
    expect(await categoryOf(record)).toBe(groceries)
  })

  it('leaves transfers, adjustments, deleted records and other wallets where they are', async () => {
    const { groceries, transfers } = await wallet()
    const others = await category('Others')
    const adjustments = await category('Adjustments', ADJUSTMENTS)
    const foreign = crypto.randomUUID()
    await db.insert(schema.accounts).values({
      id: foreign,
      walletId: '00000000-0000-4000-8000-000000000002',
      name: 'foreign',
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })
    const edited = await add({ payee: 'Zzyzx', categoryId: groceries })
    const outside = await add({ payee: 'Zzyzx', categoryId: transfers })
    const adjusted = await add({ payee: 'Zzyzx', categoryId: adjustments })
    const deleted = await add({ payee: 'Zzyzx', categoryId: others })
    await db
      .update(schema.records)
      .set({ deleted: true })
      .where(eq(schema.records.id, deleted))
    const inForeign = await add({
      payee: 'Zzyzx',
      categoryId: others,
      accountId: foreign,
    })
    const { from } = await paired(others)
    await db
      .update(schema.records)
      .set({ payee: 'Zzyzx' })
      .where(eq(schema.records.id, from))

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'records', id: edited }, groceries),
    )

    expect(moved).toBe(0)
    expect(await categoryOf(outside)).toBe(transfers)
    expect(await categoryOf(adjusted)).toBe(adjustments)
    expect(await categoryOf(deleted)).toBe(others)
    expect(await categoryOf(inForeign)).toBe(others)
    expect(await categoryOf(from)).toBe(others)
  })

  it('moves nothing into a protected category', async () => {
    const { transfers } = await wallet()
    const others = await category('Others')
    const edited = await add({ payee: 'Zzyzx', categoryId: transfers })
    const same = await add({ payee: 'Zzyzx', categoryId: others })

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'records', id: edited }, transfers),
    )

    expect(moved).toBe(0)
    expect(await categoryOf(same)).toBe(others)
  })

  it('moves nothing once the record left the category the user was offered', async () => {
    const { groceries } = await wallet()
    const others = await category('Others')
    const edited = await add({ payee: 'Zzyzx', categoryId: others })
    const same = await add({ payee: 'Zzyzx', categoryId: groceries })

    const moved = await db.transaction((tx) =>
      moveSamePayee(tx, WALLET, { table: 'records', id: edited }, groceries),
    )

    expect(moved).toBe(0)
    expect(await categoryOf(same)).toBe(groceries)
  })
})
