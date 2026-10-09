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
