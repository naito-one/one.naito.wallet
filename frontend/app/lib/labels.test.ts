import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { removeLabel } from './labels'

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
const CATEGORY = '00000000-0000-4000-8000-00000000000a'

async function storeLabel() {
  const id = crypto.randomUUID()
  await db.insert(schema.labels).values({
    id,
    walletId: WALLET,
    name: id.slice(0, 8),
    color: '#fff',
    created: new Date(),
  })
  return id
}

async function storeBudget(categoryId: string | null, labelIds: string[]) {
  const id = crypto.randomUUID()
  await db.insert(schema.budgets).values({
    id,
    walletId: WALLET,
    categoryId,
    startDate: new Date(),
    recurrenceRule: 'FREQ=MONTHLY',
    idKey: new Uint8Array(32),
    created: new Date(),
  })
  if (labelIds.length > 0) {
    await db
      .insert(schema.budgetLabels)
      .values(labelIds.map((labelId) => ({ budgetId: id, labelId })))
  }
  return id
}

const isDeleted = (id: string) =>
  db
    .select({ deleted: schema.budgets.deleted })
    .from(schema.budgets)
    .where(eq(schema.budgets.id, id))
    .then(([row]) => row?.deleted)

describe('removeLabel', () => {
  it('deletes the budgets it leaves with neither category nor label', async () => {
    const trip = await storeLabel()
    const work = await storeLabel()
    const onlyTrip = await storeBudget(null, [trip])
    const alsoWork = await storeBudget(null, [trip, work])
    const withCategory = await storeBudget(CATEGORY, [trip])

    await db.transaction((tx) => removeLabel(tx, trip))

    expect(await isDeleted(onlyTrip)).toBe(true)
    expect(await isDeleted(alsoWork)).toBe(false)
    expect(await isDeleted(withCategory)).toBe(false)
    const links = await db
      .select()
      .from(schema.budgetLabels)
      .where(eq(schema.budgetLabels.labelId, trip))
    expect(links.every((link) => link.deleted)).toBe(true)
  })
})
