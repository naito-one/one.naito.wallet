import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import en from '../../i18n/locales/en'
import {
  ADJUSTMENTS,
  CATEGORY_TEMPLATES,
  type CategoryTemplateName,
  categoriesMatching,
  categoryDepth,
  categoryHeight,
  categorySubtree,
  categoryTree,
  type CategoryInput,
  DEBTS_PAID,
  defaultCategoryId,
  defaultCategoryRows,
  defaultNameOf,
  defaultNames,
  insertCategory,
  insertDefaultCategories,
  isTransfer,
  KEYED_CATEGORY_PATHS,
  MAX_CATEGORY_DEPTH,
  MISSING_PATH,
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
  it('is true for a half whose counterpart was never stored', () => {
    // an import holding one side of a transfer, or a transfer outside the wallet, has no link
    expect(isTransfer(transfers(), null)).toBe(true)
  })

  it('is true for a paired half', () => {
    expect(isTransfer(transfers(), crypto.randomUUID())).toBe(true)
  })

  it('is true for a paired record whatever category it carries', () => {
    // writeRecord and deleteRecord act on the pair, so the record must show as a transfer too
    expect(isTransfer(category(), crypto.randomUUID())).toBe(true)
  })

  it('is true for a paired record whose category this device does not hold', () => {
    // categories and records sync separately, so the record can arrive before its category
    expect(isTransfer(undefined, crypto.randomUUID())).toBe(true)
  })

  it('is false for an ordinary record', () => {
    expect(isTransfer(category(), null)).toBe(false)
  })

  it('is false for a record of another protected category', () => {
    expect(isTransfer(category({ key: ADJUSTMENTS }), null)).toBe(false)
  })

  it('is false for an unpaired record whose category this device does not hold', () => {
    expect(isTransfer(undefined, null)).toBe(false)
  })
})

describe('recordCategories', () => {
  it('leaves out the transfers category', () => {
    const groceries = category()
    const chosen = recordCategories([groceries, transfers()])

    expect(chosen).toEqual([groceries])
  })

  it('keeps every other protected category', () => {
    const adjustments = category({ key: ADJUSTMENTS })

    expect(recordCategories([adjustments])).toEqual([adjustments])
  })

  it('leaves out every duplicate of the transfers category', () => {
    // the schema doesn't stop a wallet from holding two
    expect(recordCategories([transfers(), transfers()])).toEqual([])
  })

  it('keeps a category nested under the transfers category', () => {
    // only the `transfers` key makes a record a transfer. A category under it is an ordinary one
    const transfersCategory = transfers()
    const nested = category({ categoryId: transfersCategory.id })

    expect(recordCategories([transfersCategory, nested])).toEqual([nested])
  })
})

describe('categoryTree', () => {
  it('shows a category caught in a cycle as a root, so the user can repair it', () => {
    // another device can write a cycle. A category missing from the tree could never be fixed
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

  it('keeps a category under its parent even when that parent is in a cycle', () => {
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id
    const hanging = category({ categoryId: right.id })

    const tree = categoryTree([left, right, hanging])
    const under = tree.find((node) => node.id === right.id)

    expect(under?.children.map((child) => child.id)).toEqual([hanging.id])
  })
})

describe('categoriesMatching', () => {
  it('keeps the ancestors of a matching category so the tree still nests it', () => {
    const food = category({ name: 'Food' })
    const groceries = category({ name: 'Groceries', categoryId: food.id })
    const fruit = category({ name: 'Fruit', categoryId: groceries.id })
    const rent = category({ name: 'Rent' })

    const tree = categoryTree(
      categoriesMatching([food, groceries, fruit, rent], 'fru'),
    )

    expect(tree.map((node) => node.id)).toEqual([food.id])
    expect(tree[0]!.children[0]!.children.map((node) => node.id)).toEqual([
      fruit.id,
    ])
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

  it('terminates on a category caught in a cycle', () => {
    // moving a category out of the cycle is how the user repairs it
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

  it('files an ordinary record under the category the user picked', () => {
    expect(
      recordCategory({
        transfer: false,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: PICKED,
      }),
    ).toBe(PICKED)
  })

  it('files a new transfer under the transfers category of the wallet', () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(TRANSFERS_ID)
  })

  it('keeps a stored transfer in the category it already carries', () => {
    // a wallet can hold two categories with the key. `find` may return the other one
    expect(
      recordCategory({
        transfer: true,
        stored: STORED,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(STORED)
  })

  it('ignores the picked category on a transfer', () => {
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

// the tests below run against a real database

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

// id and `idKey` the default categories derive from
const SEEDED = { id: WALLET, idKey: new Uint8Array(32).fill(1) }
const ACCOUNT = '00000000-0000-4000-8000-00000000000a'

/**
 * Store a category without any check, like a row synced from another device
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
    value: '12.000000000000000000',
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
    value: '-900.000000000000000000',
    startDate: new Date(),
    idKey: new Uint8Array(32),
    created: new Date(),
  })
  return id
}

async function storeBudget(categoryId: string) {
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
  return id
}

const read = (id: string) =>
  db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, id))
    .then((rows) => rows[0])

describe('insertDefaultCategories', () => {
  it('derives the same ids for one wallet every time it runs', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const first = (await db.select().from(schema.categories)).map((c) => c.id)
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const again = (await db.select().from(schema.categories)).map((c) => c.id)

    expect(first.length).toBeGreaterThan(0)
    expect([...again].sort()).toEqual([...first].sort())
  })

  it('derives different ids under another idKey', async () => {
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const mine = new Set(
      (await db.select().from(schema.categories)).map((c) => c.id),
    )
    await database.truncate()
    await db.transaction((tx) =>
      insertDefaultCategories(tx, {
        id: WALLET,
        idKey: new Uint8Array(32).fill(2),
      }),
    )
    const theirs = (await db.select().from(schema.categories)).map((c) => c.id)

    expect(theirs.some((id) => mine.has(id))).toBe(false)
  })

  it('derives the id of a keyed category nested under an unkeyed parent', async () => {
    // the parents of the nested keyed defaults must be derived too, or they get duplicated
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const stored = await db.select().from(schema.categories)
    const paid = stored.find((c) => c.key === DEBTS_PAID)!

    expect(paid.categoryId).not.toBeNull()
    const parent = stored.find((c) => c.id === paid.categoryId)!
    expect(parent.key).toBeNull()
    // seeding again gives the same parent
    await database.truncate()
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const after = await db.select().from(schema.categories)
    expect(after.find((c) => c.key === DEBTS_PAID)!.categoryId).toBe(parent.id)
  })

  it('seeds every template as a tree shallower than the maximum depth', async () => {
    // so the user has one level to spare
    for (const template of CATEGORY_TEMPLATES) {
      await database.truncate()
      await db.transaction((tx) =>
        insertDefaultCategories(tx, SEEDED, template),
      )
      const stored = await db.select().from(schema.categories)
      const byId = new Map(stored.map((c) => [c.id, c]))
      const deepest = Math.max(...stored.map((c) => categoryDepth(byId, c.id)))
      expect(deepest).toBeLessThan(MAX_CATEGORY_DEPTH)
    }
  })
})

describe('the category templates', () => {
  const rowsOf = (template: CategoryTemplateName) =>
    defaultCategoryRows(SEEDED, template)

  it('share the keyed categories, with the same id and name', () => {
    const keyed = (template: CategoryTemplateName) =>
      rowsOf(template)
        .filter((row) => row.key)
        .map(({ id, name, key }) => ({ id, name, key }))
        .sort((a, b) => a.id.localeCompare(b.id))
    for (const template of CATEGORY_TEMPLATES) {
      expect(keyed(template)).toEqual(keyed('empty'))
    }
  })

  it('never give one category two names, so its default name is always known', () => {
    const names = new Map<string, string>()
    for (const template of CATEGORY_TEMPLATES) {
      for (const row of rowsOf(template)) {
        expect(names.get(row.id) ?? row.name).toBe(row.name)
        names.set(row.id, row.name)
      }
    }
  })

  it('have an English text for the name of every category', () => {
    const defaults = defaultNames(SEEDED.idKey)
    for (const template of CATEGORY_TEMPLATES) {
      for (const row of rowsOf(template)) {
        const { nameKey } = defaults.get(row.id)!
        const text = nameKey
          .split('.')
          .reduce<unknown>(
            (node, part) => (node as Record<string, unknown>)?.[part],
            en.categories,
          )
        expect(text, nameKey).toBeTypeOf('string')
      }
    }
  })
})

describe('defaultNameOf', () => {
  const defaults = defaultNames(SEEDED.idKey)
  const groceries = defaultCategoryId(SEEDED.idKey, 'Food, drinks/Groceries')

  it('finds the default name of a category that kept it', () => {
    expect(
      defaultNameOf({ id: groceries, name: 'Groceries', key: null }, defaults)
        ?.nameKey,
    ).toBe('personal.groceries')
  })

  it('finds nothing for a default category the user renamed, nor for one of their own', () => {
    expect(
      defaultNameOf({ id: groceries, name: 'Courses', key: null }, defaults),
    ).toBeUndefined()
    expect(
      defaultNameOf(
        { id: crypto.randomUUID(), name: 'Groceries', key: null },
        defaults,
      ),
    ).toBeUndefined()
  })

  it('finds the default name of the transfers category whatever it is stored as', () => {
    const id = defaultCategoryId(SEEDED.idKey, KEYED_CATEGORY_PATHS[TRANSFERS]!)
    expect(
      defaultNameOf({ id, name: 'Virement', key: TRANSFERS }, defaults)?.name,
    ).toBe('Transfers')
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

  it('stores a root category without a key', async () => {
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

  it('refuses a parent that would put the category past the maximum depth', async () => {
    const root = await store()
    const second = await store({ categoryId: root.id })
    const third = await store({ categoryId: second.id })

    await expect(
      db.transaction((tx) =>
        insertCategory(tx, WALLET, input({ categoryId: third.id })),
      ),
    ).rejects.toThrow(/past 3/)
  })

  it('refuses a parent this device does not hold', async () => {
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

  it('saves the values the user entered', async () => {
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

  it('refuses moving a category under one of its descendants', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })

    await expect(
      db.transaction((tx) =>
        moveCategory(tx, root.id, input({ categoryId: child.id })),
      ),
    ).rejects.toThrow(/is below category/)
  })

  it('refuses a move that would push its descendants past the maximum depth', async () => {
    // a branch two levels tall can't go under a category on the second level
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

  it('terminates when another device synced a cycle elsewhere in the wallet', async () => {
    // we don't validate a synced `categoryId`, so a cycle can arrive from another device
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

  it('keeps the name of the transfers category', async () => {
    // the record list shows "Transfer" and "Transfer outside" instead of the name
    const stored = await store({ key: TRANSFERS, name: 'Transfer' })

    await db.transaction((tx) =>
      moveCategory(tx, stored.id, input({ name: 'Something else' })),
    )

    expect((await read(stored.id))?.name).toBe('Transfer')
  })

  it('renames another protected category', async () => {
    const stored = await store({ key: ADJUSTMENTS, name: 'Adjustments' })

    await db.transaction((tx) =>
      moveCategory(tx, stored.id, input({ name: 'Corrections' })),
    )

    expect((await read(stored.id))?.name).toBe('Corrections')
  })

  it('moves a category caught in a cycle back up to be a root', async () => {
    // moving a category out of a synced cycle is how the user repairs it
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
  it('refuses the Missing category, which imports book rows under', async () => {
    await db.insert(schema.wallets).values({
      id: WALLET,
      name: 'Wallet',
      currency: 'CHF',
      idKey: SEEDED.idKey,
      created: new Date(),
    })
    await db.transaction((tx) => insertDefaultCategories(tx, SEEDED))
    const missing = defaultCategoryId(SEEDED.idKey, MISSING_PATH)
    const destination = await store()

    await expect(
      db.transaction((tx) => removeCategory(tx, missing, destination.id)),
    ).rejects.toThrow(/cannot be without/)
  })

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

  it('refuses merging into the transfers category', async () => {
    // the record form hides this category too, but the refusal must also hold here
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

  it('moves every record, planned payment and budget to the destination, then deletes it', async () => {
    const stored = await store()
    const destination = await store()
    const record = await storeRecord(stored.id)
    const plan = await storePlanned(stored.id)
    const budget = await storeBudget(stored.id)

    await db.transaction((tx) => removeCategory(tx, stored.id, destination.id))

    const [movedRecord] = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.id, record))
    const [movedPlan] = await db
      .select()
      .from(schema.planned)
      .where(eq(schema.planned.id, plan))
    const [movedBudget] = await db
      .select()
      .from(schema.budgets)
      .where(eq(schema.budgets.id, budget))
    expect(movedRecord?.categoryId).toBe(destination.id)
    expect(movedPlan?.categoryId).toBe(destination.id)
    expect(movedBudget?.categoryId).toBe(destination.id)
    expect((await read(stored.id))?.deleted).toBe(true)
  })

  it('moves deleted records too', async () => {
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

  it('deletes the whole branch and moves what its descendants hold to the destination', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })
    const grandchild = await store({ categoryId: child.id })
    const destination = await store()
    const record = await storeRecord(grandchild.id)
    const plan = await storePlanned(child.id)

    await db.transaction((tx) => removeCategory(tx, root.id, destination.id))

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
    expect((await read(child.id))?.deleted).toBe(true)
    expect((await read(grandchild.id))?.deleted).toBe(true)
  })

  it('refuses a branch holding a category the wallet cannot be without', async () => {
    const root = await store()
    await store({ categoryId: root.id, key: ADJUSTMENTS })
    const destination = await store()

    await expect(
      db.transaction((tx) => removeCategory(tx, root.id, destination.id)),
    ).rejects.toThrow(/cannot be without/)
  })

  it('refuses a destination inside the branch it deletes', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })

    await expect(
      db.transaction((tx) => removeCategory(tx, root.id, child.id)),
    ).rejects.toThrow(/inside the branch/)
  })

  it('deletes a branch without a destination when it holds only deleted records', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })
    await storeRecord(child.id, true)

    await db.transaction((tx) => removeCategory(tx, root.id, null))

    expect((await read(root.id))?.deleted).toBe(true)
    expect((await read(child.id))?.deleted).toBe(true)
  })

  it('refuses no destination while the branch holds a record', async () => {
    const root = await store()
    const child = await store({ categoryId: root.id })
    await storeRecord(child.id)

    await expect(
      db.transaction((tx) => removeCategory(tx, root.id, null)),
    ).rejects.toThrow(/needs a destination/)
  })

  it('refuses no destination while the branch holds a planned payment', async () => {
    const root = await store()
    await storePlanned(root.id)

    await expect(
      db.transaction((tx) => removeCategory(tx, root.id, null)),
    ).rejects.toThrow(/needs a destination/)
  })

  it('refuses no destination while the branch holds a budget', async () => {
    const root = await store()
    await storeBudget(root.id)

    await expect(
      db.transaction((tx) => removeCategory(tx, root.id, null)),
    ).rejects.toThrow(/needs a destination/)
  })
})

describe('categorySubtree', () => {
  it('is empty when no category is given', () => {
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

  it('takes everything under each given category', () => {
    const food = category({ name: 'Food' })
    const groceries = category({ name: 'Groceries', categoryId: food.id })
    const rent = category({ name: 'Rent' })

    expect(
      categorySubtree([food, groceries, rent], [food.id, rent.id]),
    ).toEqual(new Set([food.id, groceries.id, rent.id]))
  })

  it('keeps a category the wallet does not hold, so a filter on it matches nothing', () => {
    // the filter's ids come from the URL. A category may have been deleted since
    expect(categorySubtree([category()], ['gone'])).toEqual(new Set(['gone']))
  })

  it('terminates on a cycle', () => {
    // another device can write a cycle
    const left = category()
    const right = category({ categoryId: left.id })
    left.categoryId = right.id

    expect(categorySubtree([left, right], [left.id])).toEqual(
      new Set([left.id, right.id]),
    )
  })
})
