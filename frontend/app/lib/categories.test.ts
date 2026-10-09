import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import {
  ADJUSTMENTS,
  categoryDepth,
  categoryHeight,
  categorySubtree,
  categoryTree,
  type CategoryInput,
  DEBTS_PAID,
  insertCategory,
  insertDefaultCategories,
  isTransfer,
  MAX_CATEGORY_DEPTH,
  moveCategory,
  recordCategories,
  recordCategory,
  removeCategory,
  TRANSFERS,
} from './categories'

const WALLET = '00000000-0000-4000-8000-000000000001'

function category(overrides: Partial<schema.Category> = {}): schema.Category {
  return {
    id: crypto.randomUUID(),
    walletId: WALLET,
    categoryId: null,
    name: 'Groceries',
    color: '#123456',
    icon: 'material-symbols:apps',
    key: null,
    opTime: new Date('2026-01-01T00:00:00.000Z'),
    deleted: false,
    ...overrides,
  }
}

const transfers = () => category({ name: 'Transfers', key: TRANSFERS })

describe('isTransfer', () => {
  it('reads a half whose counterpart was never stored as a transfer', () => {
    // the bug: an import that held only one side of the transfer, and a transfer to outside the wallet, both leave the link null
    expect(isTransfer(transfers(), null)).toBe(true)
  })

  it('reads a paired half as a transfer', () => {
    expect(isTransfer(transfers(), crypto.randomUUID())).toBe(true)
  })

  it('reads a paired record as a transfer whatever category it carries', () => {
    // updateRecord and deleteRecord already act on the pair, so the entry saying otherwise would be the one lying
    expect(isTransfer(category(), crypto.randomUUID())).toBe(true)
  })

  it('reads a paired record whose category this device does not hold as a transfer', () => {
    // a stream delivers categories and records separately, so holding the record without its category is ordinary
    expect(isTransfer(undefined, crypto.randomUUID())).toBe(true)
  })

  it('reads an ordinary record as no transfer', () => {
    expect(isTransfer(category(), null)).toBe(false)
  })

  it('reads a record of another protected category as no transfer', () => {
    expect(isTransfer(category({ key: ADJUSTMENTS }), null)).toBe(false)
  })

  it('cannot tell an unpaired record with no category held', () => {
    expect(isTransfer(undefined, null)).toBe(false)
  })
})

describe('recordCategories', () => {
  it('leaves out the transfers category, which the transfer actions own', () => {
    const groceries = category()
    const chosen = recordCategories([groceries, transfers()])

    expect(chosen).toEqual([groceries])
  })

  it('keeps every other protected category, which a record may be filed under by hand', () => {
    const adjustments = category({ key: ADJUSTMENTS })

    expect(recordCategories([adjustments])).toEqual([adjustments])
  })

  it('leaves out every duplicate of the transfers category', () => {
    // nothing stops a wallet holding two, until the keyed defaults get deterministic ids (docs/decisions.md)
    expect(recordCategories([transfers(), transfers()])).toEqual([])
  })
})

describe('recordCategories', () => {
  it('keeps a category nested under the transfers category, which is no transfer itself', () => {
    // only the `transfers` key makes a record a transfer, so a category the user nested under it is an ordinary one. categoryTree then shows it as a root, the way it shows any category whose parent is missing
    const transfersCategory = transfers()
    const nested = category({ categoryId: transfersCategory.id })

    expect(recordCategories([transfersCategory, nested])).toEqual([nested])
  })
})

describe('categoryTree', () => {
  it('shows a category caught in a cycle as a root, so the user can repair it', () => {
    // another device can write a cycle however carefully this one refuses to make one, and a category nobody can reach is one nobody can fix
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id

    const tree = categoryTree([left, right])

    expect(tree.map((node) => node.id).sort()).toEqual(
      [left.id, right.id].sort(),
    )
  })

  it('shows every category exactly once when part of the wallet is a cycle', () => {
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id
    const loose = category()
    const child = category({ categoryId: loose.id })

    const seen: string[] = []
    const walk = (nodes: ReturnType<typeof categoryTree>) => {
      for (const node of nodes) {
        seen.push(node.id)
        walk(node.children)
      }
    }
    walk(categoryTree([left, right, loose, child]))

    expect(seen.sort()).toEqual([left.id, right.id, loose.id, child.id].sort())
  })

  it('hangs a category on a real parent even when that parent is in a cycle', () => {
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id
    const hanging = category({ categoryId: right.id })

    const tree = categoryTree([left, right, hanging])
    const under = tree.find((node) => node.id === right.id)

    expect(under?.children.map((child) => child.id)).toEqual([hanging.id])
  })
})

describe('categoryHeight', () => {
  it('counts a category with nothing under it as one level', () => {
    const one = category()

    expect(categoryHeight([one], one.id)).toBe(1)
  })

  it('counts the levels under a category', () => {
    const root = category()
    const middle = category({ categoryId: root.id })
    const leaf = category({ categoryId: middle.id })

    expect(categoryHeight([root, middle, leaf], root.id)).toBe(3)
  })

  it('answers rather than recursing for ever on a category caught in a cycle', () => {
    // the user moving a looped category somewhere sensible is the way out of it, so this is the repair path rather than a curiosity
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id

    expect(categoryHeight([left, right], left.id)).toBeLessThanOrEqual(2)
  })
})

describe('recordCategory', () => {
  const TRANSFERS_ID = '00000000-0000-4000-8000-0000000000aa'
  const PICKED = '00000000-0000-4000-8000-0000000000bb'
  const STORED = '00000000-0000-4000-8000-0000000000cc'

  it('stores an ordinary record under the category the user picked', () => {
    expect(
      recordCategory({
        transfer: false,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: PICKED,
      }),
    ).toBe(PICKED)
  })

  it('stores a new transfer under the wallet transfers category, which the user never picks', () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(TRANSFERS_ID)
  })

  it('leaves a stored transfer in the category it already carries', () => {
    // a wallet can hold two categories with the key, and the one this record carries may not be the one `find` returns
    expect(
      recordCategory({
        transfer: true,
        stored: STORED,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(STORED)
  })

  it("ignores what the picker last held on a transfer, whose category is not the user's to choose", () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: PICKED,
      }),
    ).toBe(TRANSFERS_ID)
  })

  it('has no category for a transfer in a wallet holding none', () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: undefined,
        chosen: PICKED,
      }),
    ).toBeUndefined()
  })

  it('has no category for an ordinary record the user never picked one for', () => {
    expect(
      recordCategory({
        transfer: false,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// Against a real database, for what the queries answer for
// ---------------------------------------------------------------------------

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

const OTHER_WALLET = '00000000-0000-4000-8000-000000000002'
const ACCOUNT = '00000000-0000-4000-8000-00000000000a'

/**
 * Store a category directly, bypassing every check, which is how a row another device wrote arrives
 */
async function store(overrides: Partial<schema.Category> = {}) {
  const row = category(overrides)
  await db.insert(schema.categories).values(row)
  return row
}

async function storeAccount(walletId = WALLET) {
  await db
    .insert(schema.accounts)
    .values({
      id: ACCOUNT,
      walletId,
      name: 'Cash',
      color: '#fff',
      currency: 'CHF',
      created: new Date(),
    })
    .onConflictDoNothing()
}

async function storeRecord(categoryId: string, deleted = false) {
  await storeAccount()
  const id = crypto.randomUUID()
  await db.insert(schema.records).values({
    id,
    accountId: ACCOUNT,
    categoryId,
    value: '12.0000',
    datetime: new Date(),
    created: new Date(),
    deleted,
  })
  return id
}

async function storePlanned(categoryId: string) {
  await storeAccount()
  const id = crypto.randomUUID()
  await db.insert(schema.planned).values({
    id,
    accountId: ACCOUNT,
    categoryId,
    name: 'Rent',
    value: '-900.0000',
    startDate: new Date(),
    created: new Date(),
  })
  return id
}

const read = (id: string) =>
  db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, id))
    .then((rows) => rows[0])

describe('insertDefaultCategories', () => {
  it('derives the same identifiers for one wallet every time it runs', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const first = (await db.select().from(schema.categories)).map((c) => c.id)
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const again = (await db.select().from(schema.categories)).map((c) => c.id)

    expect(first.length).toBeGreaterThan(0)
    expect([...again].sort()).toEqual([...first].sort())
  })

  it('derives different identifiers for another wallet', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const mine = new Set(
      (await db.select().from(schema.categories)).map((c) => c.id),
    )
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, OTHER_WALLET))
    const theirs = (await db.select().from(schema.categories)).map((c) => c.id)

    expect(theirs.some((id) => mine.has(id))).toBe(false)
  })

  it('names a keyed category what the caller asked, leaving the others in English', async () => {
    await db.transaction((tx) =>
      insertDefaultCategories(tx, WALLET, { [TRANSFERS]: 'Virement' }),
    )
    const stored = await db.select().from(schema.categories)

    expect(stored.find((c) => c.key === TRANSFERS)?.name).toBe('Virement')
    expect(stored.find((c) => c.key === ADJUSTMENTS)?.name).toBe('Adjustments')
  })

  it('identifies a keyed category by its place in the template, not by the name it was given', async () => {
    // the name is translated, so deriving the identifier from it would give one wallet different rows per language
    await db.transaction((tx) =>
      insertDefaultCategories(tx, WALLET, { [TRANSFERS]: 'Virement' }),
    )
    const named = (await db.select().from(schema.categories)).find(
      (c) => c.key === TRANSFERS,
    )!
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const english = (await db.select().from(schema.categories)).find(
      (c) => c.key === TRANSFERS,
    )!

    expect(english.id).toBe(named.id)
  })

  it('derives the identifier of a keyed category nested under an unkeyed parent', async () => {
    // the parents of the two nested keyed defaults must be derived as well, or they are what ends up duplicated
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const stored = await db.select().from(schema.categories)
    const paid = stored.find((c) => c.key === DEBTS_PAID)!

    expect(paid.categoryId).not.toBeNull()
    const parent = stored.find((c) => c.id === paid.categoryId)!
    expect(parent.key).toBeNull()
    // seeding again lands on the same parent, so nothing is left behind
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const after = await db.select().from(schema.categories)
    expect(after.find((c) => c.key === DEBTS_PAID)!.categoryId).toBe(parent.id)
  })

  it('seeds a tree the wallet has room for', async () => {
    // the shipped defaults go two levels, so a wallet starts with a level of its own to spare
    await db.transaction((tx) => insertDefaultCategories(tx, WALLET))
    const stored = await db.select().from(schema.categories)
    const byId = new Map(stored.map((c) => [c.id, c]))

    const deepest = Math.max(...stored.map((c) => categoryDepth(byId, c.id)))
    expect(deepest).toBe(2)
    expect(deepest).toBeLessThanOrEqual(MAX_CATEGORY_DEPTH)
  })
})

describe('insertCategory', () => {
  const input = (overrides: Partial<CategoryInput> = {}): CategoryInput => ({
    name: 'Coffee',
    color: '#abcdef',
    icon: 'material-symbols:apps',
    categoryId: null,
    ...overrides,
  })

  it('stores a root category carrying no key, which only the defaults have', async () => {
    const id = await db.transaction((tx) => insertCategory(tx, WALLET, input()))

    const stored = await read(id)
    expect(stored?.name).toBe('Coffee')
    expect(stored?.key).toBeNull()
    expect(stored?.categoryId).toBeNull()
  })

  it('stores a category under a parent of the same wallet', async () => {
    const parent = await store()
    const id = await db.transaction((tx) =>
      insertCategory(tx, WALLET, input({ categoryId: parent.id })),
    )

    expect((await read(id))?.categoryId).toBe(parent.id)
  })

  it('refuses a parent that would put the category past the last level', async () => {
    const root = await store()
    const second = await store({ categoryId: root.id })
    const third = await store({ categoryId: second.id })

    await expect(
      db.transaction((tx) =>
        insertCategory(tx, WALLET, input({ categoryId: third.id })),
      ),
    ).rejects.toThrow(/past 3/)
  })

  it('refuses a parent this device does not hold, which the database would accept', async () => {
    await expect(
      db.transaction((tx) =>
        insertCategory(tx, WALLET, input({ categoryId: crypto.randomUUID() })),
      ),
    ).rejects.toThrow(/No category/)
  })

  it('refuses a parent in another wallet', async () => {
    const parent = await store({ walletId: OTHER_WALLET })

    await expect(
      db.transaction((tx) =>
        insertCategory(tx, WALLET, input({ categoryId: parent.id })),
      ),
    ).rejects.toThrow(/another wallet/)
  })

  it('refuses a deleted parent', async () => {
    const parent = await store({ deleted: true })

    await expect(
      db.transaction((tx) =>
        insertCategory(tx, WALLET, input({ categoryId: parent.id })),
      ),
    ).rejects.toThrow(/is deleted/)
  })
})

describe('moveCategory', () => {
  const input = (overrides: Partial<CategoryInput> = {}): CategoryInput => ({
    name: 'Renamed',
    color: '#000000',
    icon: 'material-symbols:apps',
    categoryId: null,
    ...overrides,
  })

  it('overwrites what the user filled in', async () => {
    const stored = await store()
    await db.transaction((tx) => moveCategory(tx, stored.id, input()))

    expect((await read(stored.id))?.name).toBe('Renamed')
  })

  it('moves a category under another one', async () => {
    const parent = await store()
    const moving = await store()
    await db.transaction((tx) =>
      moveCategory(tx, moving.id, input({ categoryId: parent.id })),
    )

    expect((await read(moving.id))?.categoryId).toBe(parent.id)
  })

  it('refuses a category as its own parent', async () => {
    const stored = await store()

    await expect(
      db.transaction((tx) =>
        moveCategory(tx, stored.id, input({ categoryId: stored.id })),
      ),
    ).rejects.toThrow(/its own parent/)
  })

  it('refuses hanging a category under something already below it', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })

    await expect(
      db.transaction((tx) =>
        moveCategory(tx, root.id, input({ categoryId: child.id })),
      ),
    ).rejects.toThrow(/is below category/)
  })

  it('refuses a move that would push what is under the category past the last level', async () => {
    // a branch two levels tall cannot hang under a category that is already on the second
    const root = await store()
    const second = await store({ categoryId: root.id })
    const branch = await store()
    await store({ categoryId: branch.id })

    await expect(
      db.transaction((tx) =>
        moveCategory(tx, branch.id, input({ categoryId: second.id })),
      ),
    ).rejects.toThrow(/past 3/)
  })

  it('answers rather than hanging when another device synced a cycle elsewhere in the wallet', async () => {
    // nothing validates `categoryId` on the way in, so a cycle this device would refuse to make can still arrive
    const left = await store()
    const right = await store({ categoryId: left.id })
    await db
      .update(schema.categories)
      .set({ categoryId: right.id })
      .where(eq(schema.categories.id, left.id))

    const moving = await store()
    const parent = await store()
    await db.transaction((tx) =>
      moveCategory(tx, moving.id, input({ categoryId: parent.id })),
    )

    expect((await read(moving.id))?.categoryId).toBe(parent.id)
  })

  it('keeps the name of the transfers category, which the app names rather than the user', async () => {
    // the record list shows "Transfer" and "Transfer outside" for it, so a name the user typed would never be seen
    const stored = await store({ key: TRANSFERS, name: 'Transfer' })

    await db.transaction((tx) =>
      moveCategory(tx, stored.id, input({ name: 'Something else' })),
    )

    expect((await read(stored.id))?.name).toBe('Transfer')
  })

  it('takes the name of another protected category, which the user may rename', async () => {
    const stored = await store({ key: ADJUSTMENTS, name: 'Adjustments' })

    await db.transaction((tx) =>
      moveCategory(tx, stored.id, input({ name: 'Corrections' })),
    )

    expect((await read(stored.id))?.name).toBe('Corrections')
  })

  it('moves a category caught in a cycle back up to be a root', async () => {
    // a cycle synced from another device is repaired by moving one of its categories out of it, so this must answer
    const left = await store()
    const right = await store({ categoryId: left.id })
    await db
      .update(schema.categories)
      .set({ categoryId: right.id })
      .where(eq(schema.categories.id, left.id))

    await db.transaction((tx) =>
      moveCategory(tx, left.id, input({ categoryId: null })),
    )

    expect((await read(left.id))?.categoryId).toBeNull()
  })

  it('moves a category back up to be a root', async () => {
    const parent = await store()
    const child = await store({ categoryId: parent.id })
    await db.transaction((tx) =>
      moveCategory(tx, child.id, input({ categoryId: null })),
    )

    expect((await read(child.id))?.categoryId).toBeNull()
  })
})

describe('removeCategory', () => {
  it('refuses a category the wallet cannot be without', async () => {
    const stored = await store({ key: TRANSFERS })
    const destination = await store()

    await expect(
      db.transaction((tx) => removeCategory(tx, stored.id, destination.id)),
    ).rejects.toThrow(/cannot be without/)
  })

  it('refuses merging a category into itself', async () => {
    const stored = await store()

    await expect(
      db.transaction((tx) => removeCategory(tx, stored.id, stored.id)),
    ).rejects.toThrow(/into itself/)
  })

  it('refuses a destination this device does not hold', async () => {
    const stored = await store()

    await expect(
      db.transaction((tx) =>
        removeCategory(tx, stored.id, crypto.randomUUID()),
      ),
    ).rejects.toThrow(/No category/)
  })

  it('refuses a destination in another wallet', async () => {
    const stored = await store()
    const destination = await store({ walletId: OTHER_WALLET })

    await expect(
      db.transaction((tx) => removeCategory(tx, stored.id, destination.id)),
    ).rejects.toThrow(/another wallet/)
  })

  it('refuses merging into the transfers category, which would turn every record into a transfer', async () => {
    // the record form keeps that category out of the picker for the same reason, but nothing legitimately merges into it, so the refusal belongs here rather than only there
    const stored = await store()
    const destination = await store({ key: TRANSFERS })

    await expect(
      db.transaction((tx) => removeCategory(tx, stored.id, destination.id)),
    ).rejects.toThrow(/would read as a transfer/)
  })

  it('refuses a deleted destination', async () => {
    const stored = await store()
    const destination = await store({ deleted: true })

    await expect(
      db.transaction((tx) => removeCategory(tx, stored.id, destination.id)),
    ).rejects.toThrow(/is deleted/)
  })

  it('moves every record and planned payment to the destination, then deletes it', async () => {
    const stored = await store()
    const destination = await store()
    const record = await storeRecord(stored.id)
    const plan = await storePlanned(stored.id)

    await db.transaction((tx) => removeCategory(tx, stored.id, destination.id))

    const [movedRecord] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.id, record))
    const [movedPlan] = await db
      .select()
      .from(schema.planned)
      .where(eq(schema.planned.id, plan))
    expect(movedRecord?.categoryId).toBe(destination.id)
    expect(movedPlan?.categoryId).toBe(destination.id)
    expect((await read(stored.id))?.deleted).toBe(true)
  })

  it('moves a deleted record too, so nothing at all is left pointing at it', async () => {
    const stored = await store()
    const destination = await store()
    const record = await storeRecord(stored.id, true)

    await db.transaction((tx) => removeCategory(tx, stored.id, destination.id))

    const [moved] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.id, record))
    expect(moved?.categoryId).toBe(destination.id)
  })

  it('moves the categories under it up to its own parent rather than into the destination', async () => {
    const root = await store()
    const merging = await store({ categoryId: root.id })
    const child = await store({ categoryId: merging.id })
    const destination = await store()

    await db.transaction((tx) => removeCategory(tx, merging.id, destination.id))

    expect((await read(child.id))?.categoryId).toBe(root.id)
  })

  it('leaves the categories under a root it deleted as roots', async () => {
    const merging = await store()
    const child = await store({ categoryId: merging.id })
    const destination = await store()

    await db.transaction((tx) => removeCategory(tx, merging.id, destination.id))

    expect((await read(child.id))?.categoryId).toBeNull()
  })

  it('merges a category into one of its own descendants', async () => {
    // well defined: the records land on the descendant, and the branch moves up to where the category was
    const merging = await store()
    const destination = await store({ categoryId: merging.id })
    const record = await storeRecord(merging.id)

    await db.transaction((tx) => removeCategory(tx, merging.id, destination.id))

    const [moved] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.id, record))
    expect(moved?.categoryId).toBe(destination.id)
    expect((await read(destination.id))?.categoryId).toBeNull()
    expect((await read(merging.id))?.deleted).toBe(true)
  })
})

describe('categorySubtree', () => {
  it('takes nothing when no category was named', () => {
    const parent = category()

    expect(categorySubtree([parent], [])).toEqual(new Set())
  })

  it('takes a category and everything under it, however deep', () => {
    const parent = category({ name: 'Food' })
    const child = category({ name: 'Groceries', categoryId: parent.id })
    const grandchild = category({ name: 'Bakery', categoryId: child.id })
    const other = category({ name: 'Rent' })

    expect(
      categorySubtree([parent, child, grandchild, other], [parent.id]),
    ).toEqual(new Set([parent.id, child.id, grandchild.id]))
  })

  it('takes everything under each of the categories named', () => {
    const food = category({ name: 'Food' })
    const groceries = category({ name: 'Groceries', categoryId: food.id })
    const rent = category({ name: 'Rent' })

    expect(
      categorySubtree([food, groceries, rent], [food.id, rent.id]),
    ).toEqual(new Set([food.id, groceries.id, rent.id]))
  })

  it('takes a category the wallet does not hold as itself, so a filter naming it narrows to nothing', () => {
    // the filter's ids come from a URL, which may name a category this device has since deleted
    expect(categorySubtree([category()], ['gone'])).toEqual(new Set(['gone']))
  })

  it('passes a cycle once instead of for ever', () => {
    // another device can write a cycle however carefully this one refuses to make one
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id

    expect(categorySubtree([left, right], [left.id])).toEqual(
      new Set([left.id, right.id]),
    )
  })
})
