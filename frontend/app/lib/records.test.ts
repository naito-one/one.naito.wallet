import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { TRANSFERS } from './categories'
import {
  insertRecord,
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

async function wallet() {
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
  value: '20.0000',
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
 * Two records naming each other, as `createTransfer` writes them
 */
async function paired(transfers: string) {
  return db.transaction(async (tx) => {
    const from = await insertRecord(
      tx,
      input({ categoryId: transfers, value: '-20.0000' }),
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
      insertRecord(tx, input({ categoryId: transfers, value: '-20.0000' })),
    )

    const stored = await read(id)
    expect(stored?.categoryId).toBe(transfers)
    expect(stored?.transferId).toBeNull()
    expect(await db.select().from(schema.records)).toHaveLength(1)
  })

  it('is edited alone, since there is no second half to follow', async () => {
    const { transfers, groceries } = await wallet()
    const outside = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers })),
    )
    const other = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, value: '-5.0000' })),
    )

    const stored = (await read(outside))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-99.0000' }),
      ),
    )

    expect((await read(outside))?.value).toBe('-99.0000')
    expect((await read(other))?.value).toBe('-5.0000')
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
  it('carries an edit to its other half, taking the opposite value', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, {
        ...input({ categoryId: transfers }),
        value: '-77.0000',
      }),
    )

    expect((await read(from))?.value).toBe('-77.0000')
    expect((await read(to))?.value).toBe('77.0000')
  })

  it('deletes both halves together', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) => removeRecord(tx, stored))

    expect((await read(from))?.deleted).toBe(true)
    expect((await read(to))?.deleted).toBe(true)
  })

  it('carries no edit across a link only one side names, which an import can leave', async () => {
    // the halves have to name each other: a one-sided link is the import that held only one of the two accounts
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
        value: '-77.0000',
      }),
    )

    expect((await read(lonely))?.value).toBe('-77.0000')
    expect((await read(one))?.value).toBe('20.0000')
  })
})

describe('changing which side of the wallet a record is on', () => {
  it('writes the other half when an ordinary record becomes a transfer', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, value: '-20.0000' })),
    )

    const stored = (await read(id))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.0000' }),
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
      value: '20.0000',
      transferId: id,
    })
  })

  it("files the record under the wallet's transfers category when it becomes a transfer", async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, value: '-20.0000' })),
    )

    const stored = (await read(id))!
    // the category the user picked while the record was an expense, which it cannot keep as a transfer
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: groceries, value: '-20.0000' }),
        { toAccountId: THERE },
      ),
    )

    const from = (await read(id))!
    expect(from.categoryId).toBe(transfers)
    expect((await read(from.transferId!))?.categoryId).toBe(transfers)
  })

  it('keeps the transfers category a transfer already carries, rather than moving it to another one', async () => {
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
        input({ categoryId: groceries, value: '-20.0000' }),
        { toAccountId: THERE },
      ),
    )

    expect((await read(from))?.categoryId).toBe(second)
    expect(transfers).not.toBe(second)
  })

  it('sends the money to the account the user picked instead when a transfer is moved', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.0000' }),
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
        input({ categoryId: groceries, value: '-20.0000' }),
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
    // the record the one-sided link pointed at is somebody else's half and is left alone
    expect((await read(one))?.transferId).toBeNull()
  })

  it('keeps the pairing a record carries when the edit says nothing about it', async () => {
    const { transfers } = await wallet()
    const { from, to } = await paired(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-77.0000' }),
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
