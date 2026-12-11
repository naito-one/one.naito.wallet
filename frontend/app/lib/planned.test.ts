import { and, eq, not } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { DEBTS_PAID, DEBTS_RECEIVED, TRANSFERS } from './categories'
import { moneyToNumber } from './money'
import {
  dismissOccurrence,
  insertPlanned,
  isPlannedArchived,
  lastValidatedOccurrence,
  makeRecordRecurring,
  materialiseDue,
  nextDue,
  occurrenceList,
  removePlanned,
  restoreOccurrence,
  validateOccurrence,
  writeArchived,
  writeRecordAndMakeRecurring,
  writePlanned,
  type PlannedInput,
} from './planned'
import {
  insertRecord,
  insertTransfer,
  removeRecord,
  type RecordInput,
} from './records'
import { occurrenceId, type OccurrenceDomain } from './recurrence'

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
const DEBT = '00000000-0000-4000-8000-00000000000c'
// one EUR is worth two CHF
const ABROAD = '00000000-0000-4000-8000-00000000000d'

const MONTHLY = 'FREQ=MONTHLY'

const JANUARY = new Date('2026-01-15T10:00:00.000Z')
const FEBRUARY = new Date('2026-02-15T10:00:00.000Z')
const MARCH = new Date('2026-03-15T10:00:00.000Z')
const APRIL = new Date('2026-04-15T10:00:00.000Z')
const MAY = new Date('2026-05-15T10:00:00.000Z')

/**
 * Create a wallet with two accounts, the keyed categories, one ordinary category, one label and one debt
 */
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
  const keyed = {
    transfers: TRANSFERS,
    debtsPaid: DEBTS_PAID,
    debtsReceived: DEBTS_RECEIVED,
  }
  const categories = Object.fromEntries(
    Object.keys(keyed).map((name) => [name, crypto.randomUUID()]),
  ) as Record<keyof typeof keyed, string>
  const groceries = crypto.randomUUID()
  await db.insert(schema.categories).values([
    ...Object.entries(keyed).map(([name, key]) => ({
      id: categories[name as keyof typeof keyed],
      walletId: WALLET,
      name,
      color: '#fff',
      icon: 'x',
      key,
    })),
    {
      id: groceries,
      walletId: WALLET,
      name: 'Groceries',
      color: '#fff',
      icon: 'x',
      key: null,
    },
  ])
  const label = crypto.randomUUID()
  await db.insert(schema.labels).values({
    id: label,
    walletId: WALLET,
    name: 'Monthly',
    color: '#fff',
    created: new Date(),
  })
  await db.insert(schema.debts).values({
    id: DEBT,
    walletId: WALLET,
    payee: 'Robin',
    description: null,
    created: new Date(),
  })
  return { ...categories, groceries, label }
}

const plan = (overrides: Partial<PlannedInput> = {}): PlannedInput => ({
  accountId: HERE,
  toAccountId: null,
  categoryId: '',
  debtId: null,
  labelIds: [],
  value: '-1200.000000000000000000',
  payee: null,
  description: null,
  startDate: JANUARY,
  recurrenceRule: MONTHLY,
  autoValidate: false,
  ...overrides,
})

const input = (overrides: Partial<RecordInput> = {}): RecordInput => ({
  accountId: HERE,
  categoryId: '',
  labelIds: [],
  value: '-1200.000000000000000000',
  payee: null,
  description: null,
  datetime: JANUARY,
  ...overrides,
})

const readPlanned = (id: string) =>
  db
    .select()
    .from(schema.planned)
    .where(eq(schema.planned.id, id))
    .then((rows) => rows[0]!)

const occurrenceOf = async (
  plannedId: string,
  date: Date,
  domain: OccurrenceDomain,
) => occurrenceId((await readPlanned(plannedId)).idKey, date, domain)

const readRecord = (id: string) =>
  db
    .select()
    .from(schema.records)
    .where(eq(schema.records.id, id))
    .then((rows) => rows[0])

const recordsOf = (plannedId: string) =>
  db
    .select()
    .from(schema.records)
    .where(eq(schema.records.plannedId, plannedId))

describe('validating an occurrence', () => {
  it('writes the record under the id derived from the occurrence', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
      ),
    )

    const record = await readRecord(await occurrenceOf(id, FEBRUARY, 'records'))
    expect(record?.plannedId).toBe(id)
    expect(record?.datetime).toEqual(FEBRUARY)
  })

  it('leaves one record when the same occurrence is validated twice', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    const fields = input({ categoryId: groceries, datetime: FEBRUARY })

    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )
    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )

    expect(await recordsOf(id)).toHaveLength(1)
  })

  it('keeps what the user changed on a record that was already validated', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    const fields = input({ categoryId: groceries, datetime: FEBRUARY })
    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )
    const recordId = await occurrenceOf(id, FEBRUARY, 'records')
    await db
      .update(schema.records)
      .set({ value: '-999.000000000000000000' })
      .where(eq(schema.records.id, recordId))

    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )

    expect((await readRecord(recordId))?.value).toBe('-999.000000000000000000')
  })

  it('writes the record again once the user has deleted the one it wrote before', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    const fields = input({ categoryId: groceries, datetime: FEBRUARY })
    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )
    const recordId = await occurrenceOf(id, FEBRUARY, 'records')
    const written = (await readRecord(recordId))!
    await db.transaction((tx) => removeRecord(tx, written))

    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, {
        ...fields,
        value: '-7.000000000000000000',
      }),
    )

    expect(await readRecord(recordId)).toMatchObject({
      deleted: false,
      value: '-7.000000000000000000',
    })
  })

  it('writes both halves of a transfer again once the user has deleted them', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )
    const planned = await readPlanned(id)
    const fields = input({
      categoryId: transfers,
      value: '-50.000000000000000000',
    })
    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )
    const leaving = await occurrenceOf(id, FEBRUARY, 'records')
    const written = (await readRecord(leaving))!
    await db.transaction((tx) => removeRecord(tx, written))

    await db.transaction((tx) =>
      validateOccurrence(tx, planned, FEBRUARY, fields),
    )

    const records = await recordsOf(id)
    expect(records).toHaveLength(2)
    expect(records.every((record) => !record.deleted)).toBe(true)
  })

  it('writes both halves of a planned transfer, each pointing at the other', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: transfers,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
      ),
    )

    const leaving = await readRecord(
      await occurrenceOf(id, FEBRUARY, 'records'),
    )
    const arriving = await readRecord(
      await occurrenceOf(id, FEBRUARY, 'records:in'),
    )
    expect(leaving?.accountId).toBe(HERE)
    expect(arriving?.accountId).toBe(THERE)
    expect(leaving?.transferId).toBe(arriving?.id)
    expect(arriving?.transferId).toBe(leaving?.id)
    expect(moneyToNumber(arriving!.value)).toBe(-moneyToNumber(leaving!.value))
  })

  it('writes one record for a planned transfer with nothing on the other side', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: null,
          value: '-50.000000000000000000',
        }),
      ),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: transfers,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
      ),
    )

    const records = await recordsOf(id)
    expect(records).toHaveLength(1)
    expect(records[0]?.transferId).toBeNull()
    expect(records[0]?.categoryId).toBe(transfers)
  })

  it('files a planned transfer under the transfers category whatever category the caller passed', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: groceries,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
      ),
    )

    const leaving = await readRecord(
      await occurrenceOf(id, FEBRUARY, 'records'),
    )
    expect(leaving?.categoryId).toBe(transfers)
  })

  it('files a debt occurrence under the category matching the sign of its amount', async () => {
    const { groceries, debtsReceived } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: groceries,
          debtId: DEBT,
          value: '-1200.000000000000000000',
        }),
      ),
    )

    // the user is repaid this month, so the money comes in
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: groceries,
          value: '1200.000000000000000000',
          datetime: FEBRUARY,
        }),
      ),
    )

    const record = await readRecord(await occurrenceOf(id, FEBRUARY, 'records'))
    expect(record?.categoryId).toBe(debtsReceived)
    expect(record?.debtId).toBe(DEBT)
  })

  it("writes the record off the planned payment's debt when the caller unlinks it", async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, debtId: DEBT })),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
        { debtId: null },
      ),
    )

    const record = await readRecord(await occurrenceOf(id, FEBRUARY, 'records'))
    expect(record?.debtId).toBeNull()
    expect(record?.categoryId).toBe(groceries)
  })

  it('books the record on the debt the caller names, rather than the one the schedule holds', async () => {
    const { groceries } = await wallet()
    const other = crypto.randomUUID()
    await db.insert(schema.debts).values({
      id: other,
      walletId: WALLET,
      payee: 'Sam',
      description: null,
      created: new Date(),
    })
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, debtId: DEBT })),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
        { debtId: other },
      ),
    )

    const record = await readRecord(await occurrenceOf(id, FEBRUARY, 'records'))
    expect(record?.debtId).toBe(other)
  })

  it('files a planned transfer validated as an expense under the category the caller passed', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: groceries,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
        { toAccountId: null },
      ),
    )

    const records = await recordsOf(id)
    expect(records).toHaveLength(1)
    expect(records[0]?.categoryId).toBe(groceries)
  })

  it('writes both halves when the caller turns a planned expense into a transfer within the wallet', async () => {
    const { transfers, groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({ categoryId: groceries, value: '-50.000000000000000000' }),
      ),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({
          categoryId: groceries,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
        { toAccountId: THERE },
      ),
    )

    const leaving = await readRecord(
      await occurrenceOf(id, FEBRUARY, 'records'),
    )
    const arriving = await readRecord(
      await occurrenceOf(id, FEBRUARY, 'records:in'),
    )
    expect(arriving?.accountId).toBe(THERE)
    expect(leaving?.transferId).toBe(arriving?.id)
    expect(leaving?.categoryId).toBe(transfers)
  })
})

describe('a planned payment shared with a debt', () => {
  const sharedPlan = (groceries: string) =>
    plan({
      categoryId: groceries,
      value: '-10.000000000000000000',
      shares: [{ debtId: DEBT, value: '-10.000000000000000000' }],
      autoValidate: true,
    })

  const sharesOf = (recordId: string) =>
    db
      .select()
      .from(schema.records)
      .where(
        and(eq(schema.records.shareOf, recordId), not(schema.records.deleted)),
      )

  it('writes each share of an occurrence under an id every device derives the same', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, sharedPlan(groceries)),
    )

    for (const _ of [1, 2]) {
      await db.transaction((tx) =>
        materialiseDue(tx, WALLET, new Date('2026-01-20T00:00:00.000Z')),
      )
    }

    const main = await occurrenceOf(id, JANUARY, 'records')
    expect(await sharesOf(main)).toEqual([
      expect.objectContaining({
        id: await occurrenceOf(id, JANUARY, `share:${DEBT}`),
        debtId: DEBT,
        value: '-10.000000000000000000',
      }),
    ])
  })

  it('writes no share again for an occurrence already validated', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, sharedPlan(groceries)),
    )
    const due = new Date('2026-01-20T00:00:00.000Z')
    await db.transaction((tx) => materialiseDue(tx, WALLET, due))
    const share = await occurrenceOf(id, JANUARY, `share:${DEBT}`)
    await db
      .update(schema.records)
      .set({ deleted: true })
      .where(eq(schema.records.id, share))

    await db.transaction((tx) => materialiseDue(tx, WALLET, due))

    expect(await sharesOf(await occurrenceOf(id, JANUARY, 'records'))).toEqual(
      [],
    )
  })

  it('takes its shares from the record it is made from', async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({ categoryId: groceries, value: '-10.000000000000000000' }),
        { shares: [{ debtId: DEBT, value: '-10.000000000000000000' }] },
      ),
    )

    const record = (await readRecord(recordId))!
    const plannedId = await db.transaction((tx) =>
      makeRecordRecurring(tx, record, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )

    const shares = await db
      .select({
        debtId: schema.plannedShares.debtId,
        value: schema.plannedShares.value,
      })
      .from(schema.plannedShares)
      .where(eq(schema.plannedShares.plannedId, plannedId))
    expect(shares).toEqual([{ debtId: DEBT, value: '-10.000000000000000000' }])
  })

  it('deletes its shares with it', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, sharedPlan(groceries)),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) => removePlanned(tx, planned))

    const shares = await db
      .select({ deleted: schema.plannedShares.deleted })
      .from(schema.plannedShares)
    expect(shares).toEqual([{ deleted: true }])
  })
})

describe('dismissing an occurrence', () => {
  it('writes an entry under the id derived from the occurrence', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))

    const [entry] = await db
      .select()
      .from(schema.plannedEntries)
      .where(
        eq(schema.plannedEntries.id, await occurrenceOf(id, FEBRUARY, 'entry')),
      )
    expect(entry?.plannedId).toBe(id)
    expect(entry?.plannedDate).toEqual(FEBRUARY)
    expect(entry?.deleted).toBe(false)
  })

  it('soft deletes the entry when the occurrence is restored', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))

    await db.transaction((tx) => restoreOccurrence(tx, planned, FEBRUARY))

    const [entry] = await db
      .select()
      .from(schema.plannedEntries)
      .where(
        eq(schema.plannedEntries.id, await occurrenceOf(id, FEBRUARY, 'entry')),
      )
    expect(entry?.deleted).toBe(true)
  })

  it('restores the soft deleted entry when the occurrence is dismissed again', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))
    await db.transaction((tx) => restoreOccurrence(tx, planned, FEBRUARY))

    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))

    const entries = await db
      .select()
      .from(schema.plannedEntries)
      .where(eq(schema.plannedEntries.plannedId, id))
    expect(entries).toHaveLength(1)
    expect(entries[0]?.deleted).toBe(false)
  })

  it('dates the entry again when it is dismissed again after arriving deleted, without its date', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))
    // a deleted row arrives with placeholders in place of its sealed columns
    await db
      .update(schema.plannedEntries)
      .set({ deleted: true, plannedDate: new Date(0) })
      .where(eq(schema.plannedEntries.plannedId, id))

    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))

    const [entry] = await db
      .select()
      .from(schema.plannedEntries)
      .where(eq(schema.plannedEntries.plannedId, id))
    expect(entry).toMatchObject({ deleted: false, plannedDate: FEBRUARY })
  })
})

describe('materialising what has come due', () => {
  it('writes a record for every occurrence up to now and none after it', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET, new Date('2026-02-20T00:00:00.000Z')),
    )

    const written = await recordsOf(id)
    expect(written.map((record) => record.id).sort()).toEqual(
      [
        await occurrenceOf(id, JANUARY, 'records'),
        await occurrenceOf(id, FEBRUARY, 'records'),
      ].sort(),
    )
  })

  it('converts a planned transfer between currencies at the rates of its accounts', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: ABROAD,
          value: '-100.000000000000000000',
          autoValidate: true,
        }),
      ),
    )

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET, new Date('2026-01-20T00:00:00.000Z')),
    )

    const arriving = await readRecord(
      await occurrenceOf(id, JANUARY, 'records:in'),
    )
    expect(arriving).toMatchObject({
      accountId: ABROAD,
      value: '50.000000000000000000',
    })
  })

  it('leaves a planned payment that does not validate itself untouched', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: false })),
    )

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET, new Date('2026-02-20T00:00:00.000Z')),
    )

    expect(await recordsOf(id)).toHaveLength(0)
  })

  it('leaves a planned payment of a deleted account untouched', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )
    await db
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, HERE))

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET, new Date('2026-02-20T00:00:00.000Z')),
    )

    expect(await recordsOf(id)).toHaveLength(0)
  })

  it('writes nothing again for an occurrence whose record the user deleted', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )
    const now = new Date('2026-02-20T00:00:00.000Z')
    await db.transaction((tx) => materialiseDue(tx, WALLET, now))
    const unwanted = (await readRecord(
      await occurrenceOf(id, JANUARY, 'records'),
    ))!
    await db.transaction((tx) => removeRecord(tx, unwanted))

    await db.transaction((tx) => materialiseDue(tx, WALLET, now))

    expect((await readRecord(unwanted.id))?.deleted).toBe(true)
  })

  it('writes nothing for an occurrence the user dismissed', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, JANUARY))

    await db.transaction((tx) =>
      materialiseDue(tx, WALLET, new Date('2026-02-20T00:00:00.000Z')),
    )

    expect(
      await readRecord(await occurrenceOf(id, JANUARY, 'records')),
    ).toBeUndefined()
  })

  it('keeps what the user changed on a record it wrote earlier', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )
    const now = new Date('2026-02-20T00:00:00.000Z')
    await db.transaction((tx) => materialiseDue(tx, WALLET, now))
    const recordId = await occurrenceOf(id, JANUARY, 'records')
    await db
      .update(schema.records)
      .set({ value: '-1.000000000000000000', description: 'paid in cash' })
      .where(eq(schema.records.id, recordId))

    await db.transaction((tx) => materialiseDue(tx, WALLET, now))

    const record = await readRecord(recordId)
    expect(record?.value).toBe('-1.000000000000000000')
    expect(record?.description).toBe('paid in cash')
  })

  it('writes nothing for a planned payment of another wallet', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, autoValidate: true })),
    )

    await db.transaction((tx) =>
      materialiseDue(
        tx,
        '00000000-0000-4000-8000-0000000000ff',
        new Date('2026-02-20T00:00:00.000Z'),
      ),
    )

    expect(await recordsOf(id)).toHaveLength(0)
  })
})

describe('the next occurrence to come due', () => {
  const schedule = (startDate: Date, recurrenceRule: string | null) => ({
    startDate,
    recurrenceRule,
    timezone: 'UTC',
  })

  it('is the earliest occurrence still to come across every planned payment', () => {
    const payments = [
      schedule(JANUARY, MONTHLY),
      schedule(new Date('2026-03-01T08:00:00.000Z'), null),
    ]

    expect(nextDue(payments, new Date('2026-02-20T00:00:00.000Z'))).toEqual(
      new Date('2026-03-01T08:00:00.000Z'),
    )
  })

  it('is after now when an occurrence falls exactly now', () => {
    expect(nextDue([schedule(JANUARY, MONTHLY)], FEBRUARY)).toEqual(MARCH)
  })

  it('is null once every schedule has ended', () => {
    const payments = [
      schedule(JANUARY, 'FREQ=MONTHLY;COUNT=2'),
      schedule(JANUARY, null),
    ]

    expect(nextDue(payments, MARCH)).toBeNull()
  })
})

describe('moving a start date', () => {
  it('finds the last validated occurrence, whatever date its record now carries', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
      ),
    )
    // the user moved the record to another date. Its identifier still says which occurrence it settles
    await db
      .update(schema.records)
      .set({ datetime: new Date('2026-07-01T10:00:00.000Z') })
      .where(eq(schema.records.id, await occurrenceOf(id, FEBRUARY, 'records')))

    expect(
      await db.transaction((tx) => lastValidatedOccurrence(tx, planned, MARCH)),
    ).toEqual(FEBRUARY)
  })

  it('finds an occurrence the user validated ahead of now, whatever date its record now carries', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    // UTC keeps the hour of summer occurrences fixed
    await db.update(schema.planned).set({ timezone: 'UTC' })
    const planned = await readPlanned(id)
    for (const date of [MARCH, APRIL]) {
      await db.transaction((tx) =>
        validateOccurrence(
          tx,
          planned,
          date,
          input({ categoryId: groceries, datetime: date }),
        ),
      )
    }
    // only the identifiers say which occurrences the records settle
    await db.update(schema.records).set({ datetime: JANUARY })

    expect(
      await db.transaction((tx) =>
        lastValidatedOccurrence(tx, planned, FEBRUARY),
      ),
    ).toEqual(APRIL)
  })

  it('refuses a start date that would re-plan an occurrence the user validated ahead of now', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    // UTC keeps the hour of summer occurrences fixed
    await db.update(schema.planned).set({ timezone: 'UTC' })
    const planned = await readPlanned(id)
    for (const date of [MARCH, APRIL]) {
      await db.transaction((tx) =>
        validateOccurrence(
          tx,
          planned,
          date,
          input({ categoryId: groceries, datetime: date }),
        ),
      )
    }
    await db.update(schema.records).set({ datetime: JANUARY })

    await expect(
      db.transaction((tx) =>
        writePlanned(
          tx,
          planned,
          plan({
            categoryId: groceries,
            startDate: new Date('2026-04-01T10:00:00.000Z'),
          }),
          FEBRUARY,
        ),
      ),
    ).rejects.toThrow()
  })

  it('has no last validated occurrence while nothing has been validated', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )

    const planned = await readPlanned(id)
    expect(
      await db.transaction((tx) => lastValidatedOccurrence(tx, planned, MARCH)),
    ).toBeNull()
  })

  it('refuses a start date that is not after the last validated occurrence', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
      ),
    )

    await expect(
      db.transaction((tx) =>
        writePlanned(
          tx,
          planned,
          plan({
            categoryId: groceries,
            startDate: new Date('2026-02-01T10:00:00.000Z'),
          }),
          MARCH,
        ),
      ),
    ).rejects.toThrow()
  })

  it('accepts a start date after every validated occurrence', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
      ),
    )

    await db.transaction((tx) =>
      writePlanned(
        tx,
        planned,
        plan({ categoryId: groceries, startDate: MARCH }),
        MARCH,
      ),
    )

    expect((await readPlanned(id)).startDate).toEqual(MARCH)
  })

  it('keeps the start date without checking validated occurrences', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries, datetime: FEBRUARY }),
      ),
    )

    await db.transaction((tx) =>
      writePlanned(
        tx,
        planned,
        plan({ categoryId: groceries, description: 'Rent 2' }),
        MARCH,
      ),
    )

    expect((await readPlanned(id)).description).toBe('Rent 2')
  })
})

describe('making an existing record recurring', () => {
  it('dismisses the occurrence the record already stands for', async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, datetime: FEBRUARY })),
    )
    const record = (await readRecord(recordId))!

    const plannedId = await db.transaction((tx) =>
      makeRecordRecurring(tx, record, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )

    const planned = await readPlanned(plannedId)
    expect(planned.startDate).toEqual(FEBRUARY)
    expect((await readRecord(recordId))?.plannedId).toBe(plannedId)
    const [entry] = await db
      .select()
      .from(schema.plannedEntries)
      .where(
        eq(
          schema.plannedEntries.id,
          await occurrenceOf(plannedId, FEBRUARY, 'entry'),
        ),
      )
    expect(entry?.deleted).toBe(false)
  })

  it('stores a transfer from the account the money leaves, whichever half was opened', async () => {
    const { transfers } = await wallet()
    const leavingId = await db.transaction((tx) =>
      insertTransfer(
        tx,
        input({
          categoryId: transfers,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
        THERE,
      ),
    )
    const leaving = (await readRecord(leavingId))!
    const arriving = (await readRecord(leaving.transferId!))!

    const plannedId = await db.transaction((tx) =>
      makeRecordRecurring(tx, arriving, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )

    const planned = await readPlanned(plannedId)
    expect(planned.accountId).toBe(HERE)
    expect(planned.toAccountId).toBe(THERE)
    expect(moneyToNumber(planned.value)).toBeLessThan(0)
    expect((await readRecord(leavingId))?.plannedId).toBe(plannedId)
    expect((await readRecord(arriving.id))?.plannedId).toBe(plannedId)
  })

  it('stores a half whose counterpart this device does not hold as an outside transfer', async () => {
    const { transfers } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(
        tx,
        input({
          categoryId: transfers,
          value: '-50.000000000000000000',
          datetime: FEBRUARY,
        }),
        { transferId: '00000000-0000-4000-8000-0000000000ee' },
      ),
    )

    const record = (await readRecord(recordId))!

    const plannedId = await db.transaction((tx) =>
      makeRecordRecurring(tx, record, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )

    expect((await readPlanned(plannedId)).toAccountId).toBeNull()
  })
})

describe('a planned payment', () => {
  it('on a debt is filed under the category matching the sign of its amount', async () => {
    const { debtsPaid, debtsReceived } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: null,
          debtId: DEBT,
          value: '-50.000000000000000000',
        }),
      ),
    )
    expect((await readPlanned(id)).categoryId).toBe(debtsPaid)

    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      writePlanned(
        tx,
        planned,
        plan({
          categoryId: null,
          debtId: DEBT,
          value: '50.000000000000000000',
        }),
      ),
    )
    expect((await readPlanned(id)).categoryId).toBe(debtsReceived)
  })

  it('carries the labels it was created with', async () => {
    const { groceries, label } = await wallet()

    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, labelIds: [label] })),
    )

    const links = await db
      .select()
      .from(schema.plannedLabels)
      .where(eq(schema.plannedLabels.plannedId, id))
    expect(links).toHaveLength(1)
    expect(links[0]?.labelId).toBe(label)
  })

  it('soft deletes its labels when it is deleted', async () => {
    const { groceries, label } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries, labelIds: [label] })),
    )

    const planned = await readPlanned(id)
    await db.transaction((tx) => removePlanned(tx, planned))

    expect((await readPlanned(id)).deleted).toBe(true)
    const links = await db
      .select()
      .from(schema.plannedLabels)
      .where(eq(schema.plannedLabels.plannedId, id))
    expect(links[0]?.deleted).toBe(true)
  })
})

describe('listing the occurrences of a planned payment', () => {
  const BETWEEN = new Date('2026-02-20T10:00:00.000Z')

  const entriesOf = (plannedId: string) =>
    db
      .select()
      .from(schema.plannedEntries)
      .where(eq(schema.plannedEntries.plannedId, plannedId))

  it('lists every occurrence the schedule has produced and the next one, newest first', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)

    const occurrences = occurrenceList(planned, [], [], BETWEEN)

    expect(occurrences.map((one) => one.date)).toEqual([
      MARCH,
      FEBRUARY,
      JANUARY,
    ])
    expect(occurrences.map((one) => one.future)).toEqual([true, false, false])
  })

  it('offers one occurrence more once the one still to come has a record', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    // UTC keeps the hour of summer occurrences fixed
    await db.update(schema.planned).set({ timezone: 'UTC' })
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        MARCH,
        input({ categoryId: groceries, datetime: MARCH }),
      ),
    )

    const occurrences = occurrenceList(
      planned,
      await recordsOf(id),
      [],
      BETWEEN,
    )

    expect(occurrences.map((one) => one.date)).toEqual([
      APRIL,
      MARCH,
      FEBRUARY,
      JANUARY,
    ])
    expect(occurrences[0]).toMatchObject({ record: null, future: true })
  })

  it('offers one occurrence more once the one still to come was dismissed', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    // UTC keeps the hour of summer occurrences fixed
    await db.update(schema.planned).set({ timezone: 'UTC' })
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, MARCH))

    const occurrences = occurrenceList(
      planned,
      [],
      await entriesOf(id),
      BETWEEN,
    )

    expect(occurrences.map((one) => one.date)).toEqual([
      APRIL,
      MARCH,
      FEBRUARY,
      JANUARY,
    ])
    expect(occurrences[0]).toMatchObject({ dismissed: false, future: true })
  })

  it('offers no occurrence beyond the last one a rule produces', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({ categoryId: groceries, recurrenceRule: 'FREQ=MONTHLY;COUNT=3' }),
      ),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        MARCH,
        input({ categoryId: groceries, datetime: MARCH }),
      ),
    )

    const occurrences = occurrenceList(
      planned,
      await recordsOf(id),
      [],
      BETWEEN,
    )

    expect(occurrences.map((one) => one.date)).toEqual([
      MARCH,
      FEBRUARY,
      JANUARY,
    ])
  })

  it('shows the two records of a validated transfer as the one occurrence they settled', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: transfers, value: '-50.000000000000000000' }),
      ),
    )

    const occurrences = occurrenceList(
      planned,
      await recordsOf(id),
      [],
      BETWEEN,
    )

    expect(occurrences).toHaveLength(3)
    const february = occurrences.find(
      (one) => one.date.getTime() === FEBRUARY.getTime(),
    )
    expect(february?.record?.id).toBe(
      await occurrenceOf(id, FEBRUARY, 'records'),
    )
  })

  it('marks an occurrence the user dismissed, and leaves it without a record', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    await db.transaction((tx) => dismissOccurrence(tx, planned, FEBRUARY))

    const occurrences = occurrenceList(
      planned,
      [],
      await entriesOf(id),
      BETWEEN,
    )

    expect(
      occurrences.filter((one) => one.dismissed).map((one) => one.date),
    ).toEqual([FEBRUARY])
    expect(occurrences.every((one) => one.record === null)).toBe(true)
  })

  it('shows the record a planned payment was created from as the occurrence it stands for', async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, datetime: FEBRUARY })),
    )
    const record = (await readRecord(recordId))!
    const id = await db.transaction((tx) =>
      makeRecordRecurring(tx, record, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )
    const planned = await readPlanned(id)

    const occurrences = occurrenceList(
      planned,
      await recordsOf(id),
      await entriesOf(id),
      BETWEEN,
    )

    expect(occurrences.map((one) => one.date)).toEqual([MARCH, FEBRUARY])
    const february = occurrences[1]!
    expect(february.record?.id).toBe(recordId)
    expect(february.dismissed).toBe(false)
  })

  it('shows a record whose date the user moved off the schedule under the date it now carries', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const planned = await readPlanned(id)
    const moved = new Date('2026-02-03T08:00:00.000Z')
    await db.transaction(async (tx) => {
      await validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: groceries }),
      )
      await tx
        .update(schema.records)
        .set({ datetime: moved })
        .where(
          eq(
            schema.records.id,
            occurrenceId(planned.idKey, FEBRUARY, 'records'),
          ),
        )
    })

    const occurrences = occurrenceList(
      planned,
      await recordsOf(id),
      [],
      BETWEEN,
    )

    // the record's identifier still says which occurrence it validated
    const february = occurrences.find(
      (one) => one.date.getTime() === FEBRUARY.getTime(),
    )
    expect(february?.record?.datetime).toEqual(moved)
    expect(occurrences).toHaveLength(3)
  })
})

describe('archiving a planned payment', () => {
  const BETWEEN = new Date('2026-02-20T10:00:00.000Z')

  it('offers no occurrence after the day it was archived on', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: groceries,
          recurrenceRule: 'FREQ=MONTHLY;COUNT=12',
        }),
      ),
    )
    const active = await readPlanned(id)
    await db.transaction((tx) => writeArchived(tx, active, true, BETWEEN))
    const planned = await readPlanned(id)

    expect(isPlannedArchived(planned, BETWEEN)).toBe(true)
    expect(
      occurrenceList(planned, [], [], BETWEEN).map((one) => one.date),
    ).toEqual([FEBRUARY, JANUARY])
  })

  it('offers the next occurrence again once it is unarchived', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    const active = await readPlanned(id)
    await db.transaction((tx) => writeArchived(tx, active, true, BETWEEN))
    const archived = await readPlanned(id)
    await db.transaction((tx) => writeArchived(tx, archived, false, BETWEEN))
    const planned = await readPlanned(id)

    expect(isPlannedArchived(planned, BETWEEN)).toBe(false)
    expect(
      occurrenceList(planned, [], [], BETWEEN).map((one) => one.date),
    ).toEqual([MARCH, FEBRUARY, JANUARY])
  })
})

describe("a planned payment's time zone", () => {
  it('decides the occurrences of its schedule instead of the time zone of the device', async () => {
    const { groceries } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(tx, plan({ categoryId: groceries })),
    )
    // as if written by a device in another time zone
    await db
      .update(schema.planned)
      .set({ timezone: 'America/New_York' })
      .where(eq(schema.planned.id, id))
    const planned = await readPlanned(id)

    const occurrences = occurrenceList(
      planned,
      [],
      [],
      new Date('2026-03-20T10:00:00.000Z'),
    )

    // the US changes its clocks on 8 March, so this occurrence is an hour earlier in UTC than January's
    expect(occurrences.map((one) => one.date)).toContainEqual(
      new Date('2026-03-15T09:00:00.000Z'),
    )
  })
})

describe('editing a record and putting it on a schedule at once', () => {
  it("builds the planned payment from the stored record, not from the caller's copy", async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, datetime: FEBRUARY })),
    )
    const record = (await readRecord(recordId))!

    const plannedId = await db.transaction((tx) =>
      writeRecordAndMakeRecurring(
        tx,
        record,
        input({
          categoryId: groceries,
          value: '-900.000000000000000000',
          datetime: MARCH,
          description: 'Rent',
        }),
        {},
        { recurrenceRule: MONTHLY, autoValidate: false },
      ),
    )

    const planned = await readPlanned(plannedId)
    expect(moneyToNumber(planned.value)).toBe(-900)
    expect(planned.startDate).toEqual(MARCH)
    expect((await readRecord(recordId))?.plannedId).toBe(plannedId)
  })

  it('dismisses the occurrence the record now falls on', async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, datetime: FEBRUARY })),
    )
    const record = (await readRecord(recordId))!

    const plannedId = await db.transaction((tx) =>
      writeRecordAndMakeRecurring(
        tx,
        record,
        input({ categoryId: groceries, datetime: MARCH }),
        {},
        { recurrenceRule: MONTHLY, autoValidate: false },
      ),
    )

    const [entry] = await db
      .select()
      .from(schema.plannedEntries)
      .where(
        eq(
          schema.plannedEntries.id,
          await occurrenceOf(plannedId, MARCH, 'entry'),
        ),
      )
    expect(entry?.deleted).toBe(false)
  })

  it('refuses a start date that would re-plan the record the planned payment was created from', async () => {
    const { groceries } = await wallet()
    const recordId = await db.transaction((tx) =>
      insertRecord(tx, input({ categoryId: groceries, datetime: FEBRUARY })),
    )
    const record = (await readRecord(recordId))!
    const plannedId = await db.transaction((tx) =>
      makeRecordRecurring(tx, record, {
        recurrenceRule: MONTHLY,
        autoValidate: false,
      }),
    )
    const planned = await readPlanned(plannedId)

    await expect(
      db.transaction((tx) =>
        writePlanned(
          tx,
          planned,
          plan({ categoryId: groceries, startDate: JANUARY }),
          MARCH,
        ),
      ),
    ).rejects.toThrow()
  })
})

describe('validating one occurrence of a planned transfer', () => {
  it('sends the money to the account the caller names, rather than the one the schedule holds', async () => {
    const { transfers } = await wallet()
    const id = await db.transaction((tx) =>
      insertPlanned(
        tx,
        plan({
          categoryId: transfers,
          toAccountId: THERE,
          value: '-50.000000000000000000',
        }),
      ),
    )
    const planned = await readPlanned(id)

    // the user says this one occurrence left the wallet instead
    await db.transaction((tx) =>
      validateOccurrence(
        tx,
        planned,
        FEBRUARY,
        input({ categoryId: transfers, value: '-50.000000000000000000' }),
        { toAccountId: null },
      ),
    )

    const records = await recordsOf(id)
    expect(records).toHaveLength(1)
    expect(records[0]?.accountId).toBe(HERE)
    expect(records[0]?.transferId).toBeNull()
  })
})
