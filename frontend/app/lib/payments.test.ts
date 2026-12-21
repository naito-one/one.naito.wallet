import { eq, not } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { insertDefaultCategories } from './categories'
import { moneyToNumber } from './money'
import { insertRecord } from './records'
import {
  paymentAccountsQuery,
  paymentReview,
  takePayments,
  type Payment,
  type PaymentQueue,
} from './payments'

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

const USER = '00000000-0000-4000-8000-0000000000aa'
const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(7),
}
const SHARED = {
  id: '00000000-0000-4000-8000-000000000002',
  idKey: new Uint8Array(32).fill(8),
}

async function seedWallet(wallet = WALLET, name = 'Wallet') {
  await db.insert(schema.wallets).values({
    ...wallet,
    name,
    currency: 'CHF',
    created: new Date(),
  })
  await db.transaction((tx) => insertDefaultCategories(tx, wallet))
}

async function addAccount(name: string, currency = 'CHF', wallet = WALLET) {
  const id = crypto.randomUUID()
  await db.insert(schema.accounts).values({
    id,
    walletId: wallet.id,
    name,
    color: '#fff',
    currency,
    created: new Date(),
  })
  return id
}

let second = 0

function payment(over: Partial<Payment> = {}): Payment {
  second += 1
  return {
    id: crypto.randomUUID(),
    amount: 'CHF 12.50',
    currency: null,
    merchant: 'Migros',
    card: 'Revolut Mastercard',
    walletId: WALLET.id,
    accountId: null,
    review: false,
    at: new Date(2026, 11, 19, 12, 0, second),
    ...over,
  }
}

/**
 * The phone's storage, in memory
 */
function fakeQueue(payments: Payment[]): PaymentQueue & { held: Payment[] } {
  const queue = {
    held: [...payments],
    async list() {
      return [...queue.held]
    },
    async remove(ids: string[]) {
      queue.held = queue.held.filter((one) => !ids.includes(one.id))
    },
  }
  return queue
}

async function storedRecords() {
  return db
    .select()
    .from(schema.records)
    .where(not(schema.records.deleted))
    .orderBy(schema.records.datetime)
}

describe('queued payments', () => {
  it('stores a payment on the chosen account as an expense at the time it was made, and takes it off the queue', async () => {
    await seedWallet()
    const account = await addAccount('Revolut')
    const paid = payment({ accountId: account })
    const queue = fakeQueue([paid])

    const taken = await takePayments(db, queue, USER)

    const [record] = await storedRecords()
    expect(record).toMatchObject({
      accountId: account,
      payee: 'Migros',
      datetime: paid.at,
    })
    expect(moneyToNumber(record!.value)).toBe(-12.5)
    expect(queue.held).toEqual([])
    expect(taken.recorded).toEqual([
      {
        walletId: WALLET.id,
        accountIds: [account],
        from: paid.at,
        to: paid.at,
        count: 1,
      },
    ])
  })

  it('reads an amount written with a decimal comma and a minus sign as the same expense', async () => {
    await seedWallet()
    const account = await addAccount('Revolut')

    await takePayments(
      db,
      fakeQueue([payment({ accountId: account, amount: '−12,50 CHF' })]),
      USER,
    )

    const [record] = await storedRecords()
    expect(moneyToNumber(record!.value)).toBe(-12.5)
  })

  it('files a payment under the category its merchant had before', async () => {
    await seedWallet()
    const account = await addAccount('Revolut')
    const [cafe] = await db
      .select({ id: schema.categories.id })
      .from(schema.categories)
      .where(eq(schema.categories.name, 'Bar, cafe'))
    const coffee = cafe!.id
    await db.transaction((tx) =>
      insertRecord(tx, {
        accountId: account,
        categoryId: coffee,
        labelIds: [],
        value: '-4.50',
        payee: 'Café Bleu',
        description: null,
        datetime: new Date(2026, 11, 1),
      }),
    )

    await takePayments(
      db,
      fakeQueue([payment({ accountId: account, merchant: 'Café Bleu' })]),
      USER,
    )

    const records = await storedRecords()
    expect(records.at(-1)!.categoryId).toBe(coffee)
  })

  it('never stores a payment twice when taking it off the queue failed', async () => {
    await seedWallet()
    const account = await addAccount('Revolut')
    const paid = payment({ accountId: account })
    const stuck: PaymentQueue = {
      list: async () => [paid],
      remove: async () => {},
    }

    await takePayments(db, stuck, USER)
    await takePayments(db, stuck, USER)

    expect(await storedRecords()).toHaveLength(1)
  })

  it('leaves a payment the user wants to check, or without an amount, to the record form', async () => {
    await seedWallet()
    const account = await addAccount('Revolut')
    const checked = payment({ accountId: account, review: true })
    const unknown = payment({ accountId: account, amount: null })
    const queue = fakeQueue([checked, unknown])

    const taken = await takePayments(db, queue, USER)

    expect(await storedRecords()).toEqual([])
    expect(queue.held).toHaveLength(2)
    expect(taken.reviews).toMatchObject([
      {
        payment: checked,
        walletId: WALLET.id,
        input: { accountId: account, payee: 'Migros', datetime: checked.at },
      },
      { payment: unknown, input: { value: null } },
    ])
    expect(moneyToNumber(taken.reviews[0]!.input.value)).toBe(-12.5)
  })

  it("stores a payment in another currency than its account's as the same number in the account's currency", async () => {
    await seedWallet()
    const account = await addAccount('Revolut')
    const abroad = payment({ accountId: account, amount: '€ 9.00' })
    const queue = fakeQueue([abroad])

    await takePayments(db, queue, USER)

    const records = await storedRecords()
    expect(records.map((one) => moneyToNumber(one.value))).toEqual([-9])
    expect(queue.held).toEqual([])
  })

  it('leaves a payment on Other, on a deleted account or on a deleted wallet for the user to pick a wallet', async () => {
    await seedWallet()
    const gone = await addAccount('Closed')
    await db
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, gone))
    const onGone = payment({ accountId: gone })
    const other = payment({ walletId: null, accountId: null })
    const lostWallet = payment({
      walletId: crypto.randomUUID(),
      accountId: crypto.randomUUID(),
    })
    const queue = fakeQueue([onGone, other, lostWallet])

    const taken = await takePayments(db, queue, USER)

    expect(taken.unfiled).toEqual([onGone, other, lostWallet])
    expect(queue.held).toHaveLength(3)
  })

  it('fills a payment put in a wallet on the account named after its card, or else on its first account', async () => {
    await seedWallet()
    const first = await addAccount('Cash')
    const card = await addAccount('Revolut Mastercard')
    const accounts = await paymentAccountsQuery(db, USER)

    const named = await paymentReview(
      db,
      payment({ card: 'revolut mastercard' }),
      WALLET.id,
      accounts,
    )
    const unnamed = await paymentReview(
      db,
      payment({ card: 'Visa' }),
      WALLET.id,
      accounts,
    )

    expect([named.input.accountId, unnamed.input.accountId]).toEqual([
      card,
      first,
    ])
  })

  it('offers only the accounts of wallets the user can write to, and treats a wallet that became read-only as Other', async () => {
    await seedWallet()
    await seedWallet(SHARED, 'Shared')
    const own = await addAccount('Revolut')
    const shared = await addAccount('Joint', 'CHF', SHARED)
    await db.insert(schema.walletGrants).values({
      userId: USER,
      walletId: SHARED.id,
      grantedBy: crypto.randomUUID(),
      cipher: new Uint8Array(),
      encDomainKey: new Uint8Array(),
      accessLevel: 'read',
      grantedAt: new Date(),
      cipherSuite: 'test',
      signature: new Uint8Array(),
    })
    const onShared = payment({ walletId: SHARED.id, accountId: shared })

    const offered = await paymentAccountsQuery(db, USER)
    const taken = await takePayments(db, fakeQueue([onShared]), USER)

    expect(offered.map((one) => one.accountId)).toEqual([own])
    expect(taken.unfiled).toEqual([onShared])
  })

  it('never offers or fills the accounts of a demo wallet, since its data is made up', async () => {
    const DEMO = {
      id: '00000000-0000-4000-8000-000000000003',
      idKey: new Uint8Array(32).fill(9),
    }
    await seedWallet()
    await seedWallet(DEMO, 'Personal')
    await db
      .insert(schema.demoWallets)
      .values({ walletId: DEMO.id, kind: 'personal' })
    const own = await addAccount('Revolut')
    const demo = await addAccount('Revolut', 'CHF', DEMO)
    const onDemo = payment({ walletId: DEMO.id, accountId: demo })

    const offered = await paymentAccountsQuery(db, USER)
    const taken = await takePayments(db, fakeQueue([onDemo]), USER)

    expect(offered.map((one) => one.accountId)).toEqual([own])
    expect(taken.unfiled).toEqual([onDemo])
  })
})
