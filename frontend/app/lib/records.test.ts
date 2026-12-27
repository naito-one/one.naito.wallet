import { eq } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { ADJUSTMENTS, DEBTS_PAID, TRANSFERS } from './categories'
import { insertDebt } from './debts'
import { insertPlanned } from './planned'
import {
  insertRecord,
  insertTransfer,
  matchPeer,
  moveSamePayee,
  peerMismatch,
  recordPeer,
  removeRecord,
  renameSamePayee,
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

const OTHER_WALLET = '00000000-0000-4000-8000-000000000002'
const ELSEWHERE = '00000000-0000-4000-8000-00000000000d'
const ELSEWHERE_TOO = '00000000-0000-4000-8000-00000000000e'
// one EUR is worth two CHF in the other wallet too
const ELSEWHERE_ABROAD = '00000000-0000-4000-8000-00000000000f'
// the wallet above holds no rate for US dollars
const ELSEWHERE_US = '00000000-0000-4000-8000-000000000010'
// CHF with 3 decimals
const ELSEWHERE_FINE = '00000000-0000-4000-8000-000000000011'

/**
 * Store a second wallet, with CHF, EUR and USD accounts
 */
async function otherWallet() {
  await db.insert(schema.wallets).values({
    id: OTHER_WALLET,
    name: 'Shared',
    currency: 'CHF',
    // the other wallet's rates are relative to a unit of its own
    rate: '5',
    idKey: new Uint8Array(32),
    created: new Date(),
  })
  await db.insert(schema.accounts).values(
    [
      [ELSEWHERE, 'CHF', '1'],
      [ELSEWHERE_TOO, 'CHF', '1'],
      [ELSEWHERE_ABROAD, 'EUR', '7'],
      [ELSEWHERE_US, 'USD', '3'],
      [ELSEWHERE_FINE, 'CHF', '1'],
    ].map(([id, currency, rate]) => ({
      id: id!,
      walletId: OTHER_WALLET,
      name: id!,
      color: '#fff',
      currency: currency!,
      rate: rate!,
      decimals: id === ELSEWHERE_FINE ? 3 : 2,
      created: new Date(),
    })),
  )
  const transfers = crypto.randomUUID()
  await db.insert(schema.categories).values({
    id: transfers,
    walletId: OTHER_WALLET,
    name: 'Transfers',
    color: '#fff',
    icon: 'x',
    key: TRANSFERS,
  })
  return { otherTransfers: transfers }
}

/**
 * Send 20 CHF from `HERE` to `to` in the other wallet, with a payee, a description and a label
 */
async function sentAcross(transfers: string, to = ELSEWHERE) {
  const label = crypto.randomUUID()
  await db.insert(schema.labels).values({
    id: label,
    walletId: WALLET,
    name: 'Mine',
    color: '#fff',
    created: new Date(),
  })
  const from = await db.transaction((tx) =>
    insertTransfer(
      tx,
      input({
        categoryId: transfers,
        value: '-20.000000000000000000',
        payee: 'Partner',
        description: 'My share of the rent',
        labelIds: [label],
      }),
      to,
    ),
  )
  const stored = (await read(from))!
  return { from, to: stored.peerId!, label }
}

describe('a transfer to another wallet', () => {
  it('is a transfer outside each wallet, with each side pointing at the other', async () => {
    const { transfers } = await wallet()
    const { otherTransfers } = await otherWallet()

    const { from, to } = await sentAcross(transfers)

    expect(await read(from)).toMatchObject({
      accountId: HERE,
      categoryId: transfers,
      transferId: null,
      peerId: to,
      peerWalletId: OTHER_WALLET,
      value: '-20.000000000000000000',
    })
    expect(await read(to)).toMatchObject({
      accountId: ELSEWHERE,
      categoryId: otherTransfers,
      transferId: null,
      peerId: from,
      peerWalletId: WALLET,
      value: '20.000000000000000000',
    })
  })

  it('keeps the payee, description and labels on the side they were written on', async () => {
    const { transfers } = await wallet()
    await otherWallet()

    const { to } = await sentAcross(transfers)

    expect(await read(to)).toMatchObject({ payee: null, description: null })
    expect(
      await db
        .select()
        .from(schema.recordLabels)
        .where(eq(schema.recordLabels.recordId, to)),
    ).toEqual([])
  })

  it('converts the other side at the rates of the wallet the transfer is entered in', async () => {
    const { transfers } = await wallet()
    await otherWallet()

    const { to } = await sentAcross(transfers, ELSEWHERE_ABROAD)

    expect((await read(to))?.value).toBe('10.000000000000000000')
  })

  it('refuses to guess the other side in a currency the wallet it is entered in holds no rate for', async () => {
    const { transfers } = await wallet()
    await otherWallet()

    await expect(sentAcross(transfers, ELSEWHERE_US)).rejects.toThrow()
  })

  it('stores the amount the user gave the other side', async () => {
    const { transfers } = await wallet()
    await otherWallet()

    const from = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
        ELSEWHERE_US,
        { toValue: '23.000000000000000000' },
      ),
    )

    const to = (await read(from))!.peerId!
    expect((await read(to))?.value).toBe('23.000000000000000000')
  })

  it('is a pair only while each side points at the other and neither is deleted', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const peerOf = async (id: string) => recordPeer(db, (await read(id))!)
    expect((await peerOf(from))?.id).toBe(to)

    await db
      .update(schema.records)
      .set({ peerId: crypto.randomUUID() })
      .where(eq(schema.records.id, to))
    expect(await peerOf(from)).toBeNull()

    await db
      .update(schema.records)
      .set({ peerId: from, deleted: true })
      .where(eq(schema.records.id, to))
    expect(await peerOf(from)).toBeNull()
  })

  it('leaves the other side as it is when one side is edited', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({
          categoryId: transfers,
          value: '-35.000000000000000000',
          datetime: new Date('2026-03-05T00:00:00.000Z'),
        }),
        { toAccountId: ELSEWHERE },
      ),
    )

    expect(await read(from)).toMatchObject({
      value: '-35.000000000000000000',
      peerId: to,
    })
    expect(await read(to)).toMatchObject({
      value: '20.000000000000000000',
      datetime: new Date('2026-03-01T00:00:00.000Z'),
      peerId: from,
    })
  })

  it('keeps the link when the edit leaves the other account out', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, input({ categoryId: transfers })),
    )

    expect(await read(from)).toMatchObject({
      peerId: to,
      peerWalletId: OTHER_WALLET,
    })
  })

  it('differs from its other side by a date, or by an amount in the same currency', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)
    const differs = () =>
      db.transaction((tx) => peerMismatch(tx, from)).then((peer) => peer?.id)

    expect(await differs()).toBeUndefined()

    await db
      .update(schema.records)
      .set({ value: '-35.000000000000000000' })
      .where(eq(schema.records.id, from))
    expect(await differs()).toBe(to)

    await db
      .update(schema.records)
      .set({
        value: '-20.000000000000000000',
        datetime: new Date('2026-03-05T00:00:00.000Z'),
      })
      .where(eq(schema.records.id, from))
    expect(await differs()).toBe(to)
  })

  it('differs from its other side in another currency only by a date', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers, ELSEWHERE_ABROAD)
    const differs = () =>
      db.transaction((tx) => peerMismatch(tx, from)).then((peer) => peer?.id)

    await db
      .update(schema.records)
      .set({ value: '-35.000000000000000000' })
      .where(eq(schema.records.id, from))
    expect(await differs()).toBeUndefined()

    await db
      .update(schema.records)
      .set({ datetime: new Date('2026-03-05T00:00:00.000Z') })
      .where(eq(schema.records.id, from))
    expect(await differs()).toBe(to)
  })

  it("brings the other side's date and amount in line, and nothing else", async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)
    await db
      .update(schema.records)
      .set({ payee: 'Bank', description: 'Rent' })
      .where(eq(schema.records.id, to))
    await db
      .update(schema.records)
      .set({
        value: '-35.000000000000000000',
        datetime: new Date('2026-03-05T00:00:00.000Z'),
      })
      .where(eq(schema.records.id, from))

    await db.transaction((tx) => matchPeer(tx, from))

    expect(await read(to)).toMatchObject({
      value: '35.000000000000000000',
      datetime: new Date('2026-03-05T00:00:00.000Z'),
      payee: 'Bank',
      description: 'Rent',
    })
  })

  it("rounds the amount it brings in line to the decimals of the other side's account, which then counts as matching", async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers, ELSEWHERE_FINE)
    await db
      .update(schema.records)
      .set({ value: '-35.123400000000000000' })
      .where(eq(schema.records.id, from))

    await db.transaction((tx) => matchPeer(tx, from))

    expect((await read(to))?.value).toBe('35.123000000000000000')
    expect(await db.transaction((tx) => peerMismatch(tx, from))).toBeNull()
  })

  it('brings only the date in line across currencies', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers, ELSEWHERE_ABROAD)
    await db
      .update(schema.records)
      .set({
        value: '-35.000000000000000000',
        datetime: new Date('2026-03-05T00:00:00.000Z'),
      })
      .where(eq(schema.records.id, from))

    await db.transaction((tx) => matchPeer(tx, from))

    expect(await read(to)).toMatchObject({
      value: '10.000000000000000000',
      datetime: new Date('2026-03-05T00:00:00.000Z'),
    })
  })

  it('becomes a transfer outside, leaving the other side as it is, when its other account becomes outside', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, input({ categoryId: transfers }), {
        toAccountId: null,
      }),
    )

    expect(await read(from)).toMatchObject({
      peerId: null,
      peerWalletId: null,
      categoryId: transfers,
    })
    expect(await read(to)).toMatchObject({ peerId: from, deleted: false })
  })

  it('becomes a transfer within the wallet, leaving the other side as it is, when its other account is one of the wallet', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, input({ categoryId: transfers }), {
        toAccountId: THERE,
      }),
    )

    const edited = (await read(from))!
    expect(edited).toMatchObject({ peerId: null, peerWalletId: null })
    expect((await read(edited.transferId!))?.accountId).toBe(THERE)
    expect(await read(to)).toMatchObject({ peerId: from, deleted: false })
  })

  it('sends the money to the newly picked account of the same other wallet', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
        { toAccountId: ELSEWHERE_ABROAD },
      ),
    )

    expect((await read(from))?.peerId).toBe(to)
    expect(await read(to)).toMatchObject({
      accountId: ELSEWHERE_ABROAD,
      value: '10.000000000000000000',
    })
  })

  it('writes the other side when a transfer outside is sent to another wallet', async () => {
    const { transfers } = await wallet()
    const { otherTransfers } = await otherWallet()
    const id = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
      ),
    )

    const stored = (await read(id))!
    await db.transaction((tx) =>
      writeRecord(
        tx,
        stored,
        input({ categoryId: transfers, value: '-20.000000000000000000' }),
        { toAccountId: ELSEWHERE },
      ),
    )

    const edited = (await read(id))!
    expect(edited.peerWalletId).toBe(OTHER_WALLET)
    expect(await read(edited.peerId!)).toMatchObject({
      accountId: ELSEWHERE,
      categoryId: otherTransfers,
      peerId: id,
      value: '20.000000000000000000',
    })
  })

  it('writes a new other side when the linked record is not on this device', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const missing = crypto.randomUUID()
    const id = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: transfers }), {
        peerId: missing,
        peerWalletId: OTHER_WALLET,
      }),
    )

    const stored = (await read(id))!
    await db.transaction((tx) =>
      writeRecord(tx, stored, input({ categoryId: transfers }), {
        toAccountId: ELSEWHERE,
      }),
    )

    const edited = (await read(id))!
    expect(edited.peerId).not.toBe(missing)
    expect((await read(edited.peerId!))?.peerId).toBe(id)
  })

  it('deletes only its own side', async () => {
    const { transfers } = await wallet()
    await otherWallet()
    const { from, to } = await sentAcross(transfers)

    const stored = (await read(from))!
    await db.transaction((tx) => removeRecord(tx, stored))

    expect((await read(from))?.deleted).toBe(true)
    expect((await read(to))?.deleted).toBe(false)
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

describe('renaming a payee everywhere', () => {
  const add = (overrides: Partial<RecordInput>, debtId?: string) =>
    db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: GROCERIES, ...overrides }),
        debtId ? { debtId } : undefined,
      ),
    )

  const plan = (payee: string | null, debtId: string | null = null) =>
    db.transaction((tx) =>
      insertPlanned(tx, {
        accountId: HERE,
        toAccountId: null,
        categoryId: GROCERIES,
        debtId,
        labelIds: [],
        value: '-15.90',
        payee,
        description: null,
        startDate: new Date(2026, 0, 1),
        recurrenceRule: 'FREQ=MONTHLY',
        autoValidate: false,
      }),
    )

  const debt = (payee: string) =>
    db.transaction((tx) => insertDebt(tx, WALLET, { payee, description: null }))

  const payeeOf = async (id: string) => (await read(id))?.payee
  const plannedPayeeOf = async (id: string) =>
    (
      await db
        .select({ payee: schema.planned.payee })
        .from(schema.planned)
        .where(eq(schema.planned.id, id))
    )[0]?.payee
  const debtPayeeOf = async (id: string) =>
    (
      await db
        .select({ payee: schema.debts.payee })
        .from(schema.debts)
        .where(eq(schema.debts.id, id))
    )[0]?.payee

  /**
   * Rename the payee of the record `source`, then accept the offer to rename it everywhere
   */
  async function rename(source: string, from: string, to: string) {
    await db
      .update(schema.records)
      .set({ payee: to })
      .where(eq(schema.records.id, source))
    return db.transaction((tx) =>
      renameSamePayee(tx, WALLET, { table: 'records', id: source }, from, to),
    )
  }

  let GROCERIES: string

  beforeEach(async () => {
    GROCERIES = (await wallet()).groceries
  })

  it('renames the records of the old name whatever the case, accents and direction of their money', async () => {
    const source = await add({ payee: 'MIGROS ZUER' })
    const shouted = await add({ payee: 'migros  zuer' })
    const incoming = await add({
      payee: 'Migros-Zuer',
      value: '5.000000000000000000',
    })
    const longer = await add({ payee: 'Migros Zuerich' })
    const described = await add({ description: 'MIGROS ZUER' })

    const renamed = await rename(source, 'MIGROS ZUER', 'Migros Zürich')

    expect(renamed).toBe(2)
    expect(await payeeOf(shouted)).toBe('Migros Zürich')
    expect(await payeeOf(incoming)).toBe('Migros Zürich')
    expect(await payeeOf(longer)).toBe('Migros Zuerich')
    expect(await payeeOf(described)).toBeNull()
  })

  it('renames the records of the old name whatever their store number', async () => {
    const source = await add({ payee: 'MIGROS 4471' })
    const elsewhere = await add({ payee: 'MIGROS 2203' })
    const longer = await add({ payee: 'MIGROS BANK 2203' })

    const renamed = await rename(source, 'MIGROS 4471', 'Migros')

    expect(renamed).toBe(1)
    expect(await payeeOf(elsewhere)).toBe('Migros')
    expect(await payeeOf(longer)).toBe('MIGROS BANK 2203')
  })

  it('leaves the other stores alone when the new name is more than the old one without its number', async () => {
    const source = await add({ payee: 'MIGROS 4471' })
    const same = await add({ payee: 'Migros 4471' })
    const elsewhere = await add({ payee: 'MIGROS 2203' })

    const renamed = await rename(source, 'MIGROS 4471', 'Migros Bern')

    expect(renamed).toBe(1)
    expect(await payeeOf(same)).toBe('Migros Bern')
    expect(await payeeOf(elsewhere)).toBe('MIGROS 2203')
  })

  it('tells debts apart by the number in their name', async () => {
    const source = await add({ payee: 'Flat 101' })
    const other = await debt('Flat 102')

    const renamed = await rename(source, 'Flat 101', 'Flat')

    expect(renamed).toBe(0)
    expect(await debtPayeeOf(other)).toBe('Flat 102')
  })

  it('renames planned payments of the old name, transfers included', async () => {
    const source = await add({ payee: 'Netflx' })
    const same = await plan('NETFLX')
    const transfer = await db.transaction((tx) =>
      insertPlanned(tx, {
        accountId: HERE,
        toAccountId: THERE,
        categoryId: GROCERIES,
        debtId: null,
        labelIds: [],
        value: '-15.90',
        payee: 'Netflx',
        description: null,
        startDate: new Date(2026, 0, 1),
        recurrenceRule: 'FREQ=MONTHLY',
        autoValidate: false,
      }),
    )

    const renamed = await rename(source, 'Netflx', 'Netflix')

    expect(renamed).toBe(2)
    expect(await plannedPayeeOf(same)).toBe('Netflix')
    expect(await plannedPayeeOf(transfer)).toBe('Netflix')
  })

  it('renames a debt of the old name with its records and planned payments, whatever their spelling', async () => {
    await db.insert(schema.categories).values({
      walletId: WALLET,
      name: 'Debts',
      color: '#fff',
      icon: 'x',
      key: DEBTS_PAID,
    })
    const source = await add({ payee: 'Jane Do' })
    const owed = await debt('Jane Do')
    const onDebt = await add({ payee: 'jane do' }, owed)
    const plannedOnDebt = await plan('Jane Do', owed)
    const other = await debt('Jane Doering')
    const onOther = await add({ payee: 'Jane Do' }, other)

    const renamed = await rename(source, 'Jane Do', 'Jane Doe')

    expect(renamed).toBe(3)
    expect(await debtPayeeOf(owed)).toBe('Jane Doe')
    expect(await payeeOf(onDebt)).toBe('Jane Doe')
    expect(await plannedPayeeOf(plannedOnDebt)).toBe('Jane Doe')
    expect(await debtPayeeOf(other)).toBe('Jane Doering')
    expect(await payeeOf(onOther)).toBe('Jane Do')
  })

  it('counts only the entries whose spelling changes', async () => {
    const source = await add({ payee: 'migros' })
    const store = await add({ payee: 'MIGROS 4471' })
    const variant = await add({ payee: 'MIGROS' })
    const spelled = await add({ payee: 'Migros' })

    const renamed = await rename(source, 'migros', 'Migros')

    expect(renamed).toBe(1)
    expect(await payeeOf(variant)).toBe('Migros')
    expect(await payeeOf(spelled)).toBe('Migros')
    expect(await payeeOf(store)).toBe('MIGROS 4471')
  })

  it('leaves deleted records and other wallets alone', async () => {
    const foreign = crypto.randomUUID()
    await db.insert(schema.accounts).values({
      id: foreign,
      walletId: '00000000-0000-4000-8000-000000000002',
      name: 'foreign',
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })
    const source = await add({ payee: 'Zzyzx' })
    const deleted = await add({ payee: 'Zzyzx' })
    await db
      .update(schema.records)
      .set({ deleted: true })
      .where(eq(schema.records.id, deleted))
    const inForeign = await add({ payee: 'Zzyzx', accountId: foreign })

    const renamed = await rename(source, 'Zzyzx', 'Zyzzyx')

    expect(renamed).toBe(0)
    expect(await payeeOf(deleted)).toBe('Zzyzx')
    expect(await payeeOf(inForeign)).toBe('Zzyzx')
  })

  it('renames nothing for a payee without letters or digits', async () => {
    const source = await add({ payee: '-' })
    const dots = await add({ payee: '...' })
    const dash = await add({ payee: '-' })

    const renamed = await rename(source, '-', 'Kiosk')

    expect(renamed).toBe(0)
    expect(await payeeOf(dots)).toBe('...')
    expect(await payeeOf(dash)).toBe('-')
  })

  it('renames nothing once the source no longer carries the name the user was offered', async () => {
    const source = await add({ payee: 'Coop Pronto' })
    const same = await add({ payee: 'Coop Pronto' })
    await db
      .update(schema.records)
      .set({ payee: 'Coop Pronto Bern' })
      .where(eq(schema.records.id, source))

    const renamed = await db.transaction((tx) =>
      renameSamePayee(
        tx,
        WALLET,
        { table: 'records', id: source },
        'Coop Pronto',
        'Coop Pronto Zürich',
      ),
    )

    expect(renamed).toBe(0)
    expect(await payeeOf(same)).toBe('Coop Pronto')
  })
})
