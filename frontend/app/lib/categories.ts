import { and, eq, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { moneyToNumber, type Money } from './money'
import { uuidv5 } from './uuid'

/**
 * The category every half of a transfer belongs to
 */
export const TRANSFERS = 'transfers'

/**
 * The category an opening balance and a correction against a real-world statement belong to
 */
export const ADJUSTMENTS = 'adjustments'

/**
 * The category money leaving the wallet for a debt belongs to, which is lending money out and repaying what was borrowed
 */
export const DEBTS_PAID = 'debts_paid'

/**
 * The category money arriving in the wallet for a debt belongs to, which is borrowing money and being repaid what was lent
 */
export const DEBTS_RECEIVED = 'debts_received'

/**
 * The keys of the categories every wallet gets, which the user cannot delete and which code recognises a category by. A category's name is user-editable, so nothing ever keys off it
 */
export const PROTECTED_KEYS = [
  TRANSFERS,
  ADJUSTMENTS,
  DEBTS_PAID,
  DEBTS_RECEIVED,
]

/**
 * True if the record is considered a transfer
 *
 * The category is what makes a record one: both halves of a transfer carry the wallet's `transfers` category, and so does a transfer to or from outside the wallet, which has no second half to pair with. `records.transferId` only pairs two halves, so it says nothing about a half whose counterpart was never stored (docs/decisions.md)
 *
 * A pairing link still counts on its own, so a record paired with another is a transfer whatever category it carries. That is what `updateRecord` and `deleteRecord` already assume of a pair, and it means a record this device holds without its category is read the way it was before
 */
export function isTransfer(
  category: schema.Category | undefined,
  transferId: string | null,
): boolean {
  return category?.key === TRANSFERS || transferId !== null
}

/**
 * The categories the user may file a record under
 *
 * The wallet's `transfers` category is left out, since filing a record under it would make the record read as a transfer, which is what the transfer actions are for rather than the category picker
 */
export function recordCategories(
  categories: schema.Category[],
): schema.Category[] {
  return categories.filter((category) => category.key !== TRANSFERS)
}

/**
 * The category to store a record under, which is not always the one the picker holds
 *
 * A transfer's category is decided rather than chosen. A transfer already stored keeps the category it carries, since a wallet can hold more than one category with the `transfers` key and moving the record to whichever comes first is a change nobody asked for
 *
 * Undefined when there is no category to store it under at all, which the caller refuses rather than writing a record with none
 */
export function recordCategory(options: {
  /**
   * True if the record is considered a transfer
   */
  transfer: boolean
  /**
   * The category the record already carries, or null when it is being created
   */
  stored: string | null
  /**
   * The wallet's `transfers` category, if it holds one
   */
  transfers: string | undefined
  /**
   * The category the user picked
   */
  chosen: string | null
}): string | undefined {
  if (!options.transfer) {
    return options.chosen ?? undefined
  }
  return options.stored ?? options.transfers
}

interface CategoryTemplate {
  name: string
  color: string
  icon: string
  key?: string
  children?: CategoryTemplate[]
}

// names are stored in English and the user renames them, since a category is wallet data the server cannot read and every device holding the wallet has to agree on it
// TODO: also ship a "business" template (public/assets/businessCategories.json). port it once the create-wallet modal offers a choice of template
const DEFAULT_CATEGORIES: CategoryTemplate[] = [
  {
    name: 'Transfers',
    color: '#206270',
    icon: 'material-symbols:sync-alt-rounded',
    key: TRANSFERS,
  },
  {
    name: 'Adjustments',
    color: '#6b6b6b',
    icon: 'material-symbols:tune-rounded',
    key: ADJUSTMENTS,
  },
  {
    name: 'Food, drinks',
    color: '#bf1e4e',
    icon: 'material-symbols:restaurant-rounded',
    children: [
      {
        name: 'Bar, cafe',
        color: '#bf1e4e',
        icon: 'material-symbols:wine-bar-outline-rounded',
      },
      {
        name: 'Groceries',
        color: '#bf1e4e',
        icon: 'material-symbols:grocery',
      },
      {
        name: 'Restaurant, fast-food',
        color: '#bf1e4e',
        icon: 'material-symbols:lunch-dining-outline-rounded',
      },
    ],
  },
  {
    name: 'Shopping',
    color: '#23a3c6',
    icon: 'material-symbols:shopping-bag-outline',
    children: [
      {
        name: 'Clothes, shoes',
        color: '#23a3c6',
        icon: 'material-symbols:apparel-outline',
      },
      {
        name: 'Electronics, accessories',
        color: '#23a3c6',
        icon: 'material-symbols:devices-other-outline-rounded',
      },
      {
        name: 'Home, garden',
        color: '#23a3c6',
        icon: 'material-symbols:home-and-garden-outline-rounded',
      },
      {
        name: 'Pets, animals',
        color: '#23a3c6',
        icon: 'material-symbols:pets',
      },
      {
        name: 'Stationery, tools',
        color: '#23a3c6',
        icon: 'material-symbols:square-foot',
      },
    ],
  },
  {
    name: 'Housing',
    color: '#d6ae42',
    icon: 'material-symbols:cottage-outline-rounded',
    children: [
      {
        name: 'Energy, utilities',
        color: '#d6ae42',
        icon: 'material-symbols:bolt-outline-rounded',
      },
      {
        name: 'Maintenance, repairs',
        color: '#d6ae42',
        icon: 'material-symbols:construction-rounded',
      },
      {
        name: 'Mortgage',
        color: '#d6ae42',
        icon: 'material-symbols:real-estate-agent-outline-rounded',
      },
      {
        name: 'Property insurance',
        color: '#d6ae42',
        icon: 'material-symbols:shield-with-house-outline-rounded',
      },
      {
        name: 'Rent',
        color: '#d6ae42',
        icon: 'material-symbols:key-outline-rounded',
      },
      {
        name: 'Services',
        color: '#d6ae42',
        icon: 'material-symbols:mop-outline',
      },
    ],
  },
  {
    name: 'Transportation',
    color: '#899499',
    icon: 'material-symbols:directions-bus-outline-rounded',
    children: [
      {
        name: 'Business trips',
        color: '#899499',
        icon: 'material-symbols:work-outline',
      },
      {
        name: 'Long distance',
        color: '#899499',
        icon: 'material-symbols:travel-rounded',
      },
      {
        name: 'Public transport',
        color: '#899499',
        icon: 'material-symbols:train-outline-rounded',
      },
      {
        name: 'Taxi',
        color: '#899499',
        icon: 'material-symbols:local-taxi-outline-rounded',
      },
    ],
  },
  {
    name: 'Vehicle',
    color: '#cf22d8',
    icon: 'material-symbols:directions-car-outline-rounded',
    children: [
      {
        name: 'Fuel, electricity',
        color: '#cf22d8',
        icon: 'material-symbols:ev-station-outline-rounded',
      },
      {
        name: 'Leasing',
        color: '#cf22d8',
        icon: 'material-symbols:payments-outline-rounded',
      },
      {
        name: 'Parking',
        color: '#cf22d8',
        icon: 'material-symbols:local-parking-rounded',
      },
      {
        name: 'Rentals',
        color: '#cf22d8',
        icon: 'material-symbols:car-rental-outline-rounded',
      },
      {
        name: 'Vehicle insurance',
        color: '#cf22d8',
        icon: 'material-symbols:contract-outline-rounded',
      },
      {
        name: 'Vehicle maintenance',
        color: '#cf22d8',
        icon: 'material-symbols:build-outline-rounded',
      },
    ],
  },
  {
    name: 'Life, entertainement',
    color: '#7bc944',
    icon: 'material-symbols:boy-rounded',
    children: [
      {
        name: 'Active sport, fitness',
        color: '#7bc944',
        icon: 'material-symbols:fitness-center-rounded',
      },
      {
        name: 'Books, audio, subscriptions',
        color: '#7bc944',
        icon: 'material-symbols:book-2-outline-rounded',
      },
      {
        name: 'Charity, gifts',
        color: '#7bc944',
        icon: 'material-symbols:featured-seasonal-and-gifts',
      },
      {
        name: 'Culture, sport events',
        color: '#7bc944',
        icon: 'material-symbols:sign-language-outline-rounded',
      },
      {
        name: 'Education, development',
        color: '#7bc944',
        icon: 'material-symbols:school-outline-rounded',
      },
      {
        name: 'Health care, doctor',
        color: '#7bc944',
        icon: 'material-symbols:health-and-safety-outline-rounded',
      },
      {
        name: 'Hobbies',
        color: '#7bc944',
        icon: 'material-symbols:favorite-outline-rounded',
      },
      {
        name: 'Holiday, trips, hotels',
        color: '#7bc944',
        icon: 'material-symbols:your-trips-outline-rounded',
      },
      {
        name: 'Life events',
        color: '#7bc944',
        icon: 'material-symbols:cake-outline-rounded',
      },
      {
        name: 'Lottery, gambling',
        color: '#7bc944',
        icon: 'material-symbols:casino-outline',
      },
      {
        name: 'TV, streaming',
        color: '#7bc944',
        icon: 'material-symbols:tv-gen-outline-rounded',
      },
      {
        name: 'Wellness, beauty',
        color: '#7bc944',
        icon: 'material-symbols:health-and-beauty-outline-rounded',
      },
    ],
  },
  {
    name: 'Communication, PC',
    color: '#444ea3',
    icon: 'material-symbols:desktop-windows-outline-rounded',
    children: [
      {
        name: 'Internet',
        color: '#444ea3',
        icon: 'material-symbols:wifi-rounded',
      },
      {
        name: 'Phone, cell phone',
        color: '#444ea3',
        icon: 'material-symbols:call-outline-rounded',
      },
      {
        name: 'Postal services',
        color: '#444ea3',
        icon: 'material-symbols:mail-outline-rounded',
      },
      {
        name: 'Software, apps, games',
        color: '#444ea3',
        icon: 'material-symbols:deployed-code-update-outline-rounded',
      },
    ],
  },
  {
    name: 'Financial expenses',
    color: '#27b58d',
    icon: 'material-symbols:payments-outline-rounded',
    children: [
      {
        name: 'Advisory',
        color: '#27b58d',
        icon: 'material-symbols:partner-exchange-outline-rounded',
      },
      {
        name: 'Charges, Fees',
        color: '#27b58d',
        icon: 'material-symbols:toll-outline-rounded',
      },
      {
        name: 'Fines',
        color: '#27b58d',
        icon: 'material-symbols:gavel-rounded',
      },
      {
        name: 'Insurances',
        color: '#27b58d',
        icon: 'material-symbols:contract-outline-rounded',
      },
      {
        name: 'Loan, interests',
        color: '#27b58d',
        icon: 'material-symbols:credit-card-outline',
        key: DEBTS_PAID,
      },
      {
        name: 'Taxes',
        color: '#27b58d',
        icon: 'material-symbols:send-money-rounded',
      },
    ],
  },
  {
    name: 'Investments',
    color: '#d63956',
    icon: 'material-symbols:currency-exchange-rounded',
    children: [
      {
        name: 'Collections',
        color: '#d63956',
        icon: 'material-symbols:apps',
      },
      {
        name: 'Financial investments',
        color: '#d63956',
        icon: 'material-symbols:finance-mode-rounded',
      },
      {
        name: 'Realty',
        color: '#d63956',
        icon: 'material-symbols:apartment-rounded',
      },
      {
        name: 'Savings',
        color: '#d63956',
        icon: 'material-symbols:savings-outline-rounded',
      },
      {
        name: 'Vehicles, chattels',
        color: '#d63956',
        icon: 'material-symbols:garage-outline-rounded',
      },
    ],
  },
  {
    name: 'Income',
    color: '#f7d033',
    icon: 'material-symbols:finance-chip-outline',
    children: [
      {
        name: 'Checks, coupons',
        color: '#f7d033',
        icon: 'material-symbols:checkbook-outline-rounded',
      },
      {
        name: 'Dues, grants',
        color: '#f7d033',
        icon: 'material-symbols:verified-outline-rounded',
      },
      {
        name: 'Gifts',
        color: '#f7d033',
        icon: 'material-symbols:featured-seasonal-and-gifts',
      },
      {
        name: 'Interests, dividends',
        color: '#f7d033',
        icon: 'material-symbols:request-quote-outline-rounded',
      },
      {
        name: 'Lending, renting',
        color: '#f7d033',
        icon: 'material-symbols:credit-card-outline',
        key: DEBTS_RECEIVED,
      },
      {
        name: 'Lottery, gambling',
        color: '#f7d033',
        icon: 'material-symbols:casino-outline',
      },
      {
        name: 'Refunds (tax, purchase)',
        color: '#f7d033',
        icon: 'material-symbols:undo-rounded',
      },
      {
        name: 'Rental income',
        color: '#f7d033',
        icon: 'material-symbols:wifi-home-outline-rounded',
      },
      {
        name: 'Sale',
        color: '#f7d033',
        icon: 'material-symbols:package-2-outline',
      },
      {
        name: 'Wage, invoices',
        color: '#f7d033',
        icon: 'material-symbols:money-outline-rounded',
      },
    ],
  },
  {
    name: 'Others',
    color: '#707070',
    icon: 'material-symbols:other-admission-outline-rounded',
    children: [
      {
        name: 'Missing',
        color: '#707070',
        icon: 'material-symbols:unknown-document-outline-rounded',
      },
    ],
  },
]

/**
 * One default category, flattened to the path its identifier is derived from
 */
interface FlatDefault {
  path: string
  parentPath: string | null
  template: CategoryTemplate
}

// every default in pre-order, so a parent always comes before the categories it holds and one insert writes them in an order their `categoryId` can be read in
const FLAT_DEFAULTS: FlatDefault[] = (() => {
  const flat: FlatDefault[] = []
  const walk = (nodes: CategoryTemplate[], parentPath: string | null) => {
    for (const node of nodes) {
      if (node.name.includes('/')) {
        // the identifier is derived from the names joined by a slash, so a name carrying one could collide with a category nested somewhere else
        throw new Error(
          `Default category "${node.name}" cannot have a slash in its name`,
        )
      }
      const path = parentPath ? `${parentPath}/${node.name}` : node.name
      flat.push({ path, parentPath, template: node })
      walk(node.children ?? [], path)
    }
  }
  walk(DEFAULT_CATEGORIES, null)
  return flat
})()

/**
 * The path of every default category, in the order a wallet stores them
 *
 * An importer reading a format that names its categories by name rather than by identifier maps each of its own names to one of these, and turns it into the identifier the new wallet holds with `defaultCategoryId`
 */
export const DEFAULT_CATEGORY_PATHS: readonly string[] = FLAT_DEFAULTS.map(
  (entry) => entry.path,
)

/**
 * The path of each default category the app recognises by key, by that key
 */
export const KEYED_CATEGORY_PATHS: Readonly<Record<string, string>> =
  Object.fromEntries(
    FLAT_DEFAULTS.filter((entry) => entry.template.key).map((entry) => [
      entry.template.key,
      entry.path,
    ]),
  )

/**
 * Store the categories a new wallet starts with, parents before their children
 *
 * Runs inside the transaction that creates the wallet, so a wallet never exists without the categories a record needs
 *
 * @param names The name to give a keyed category, by its key, for the ones the app names itself. Anything left out takes the template's English name, which the user renames
 */
export async function insertDefaultCategories(
  tx: LocalTx,
  walletId: string,
  names: Partial<Record<string, string>> = {},
) {
  await tx.insert(schema.categories).values(
    FLAT_DEFAULTS.map(({ path, parentPath, template }) => ({
      id: defaultCategoryId(walletId, path),
      walletId,
      categoryId:
        parentPath === null ? null : defaultCategoryId(walletId, parentPath),
      // the identifier comes from the template name, so a translated name changes nothing about which row this is
      name: (template.key && names[template.key]) || template.name,
      color: template.color,
      icon: template.icon,
      key: template.key ?? null,
    })),
  )
}

/**
 * The identifier a wallet's default category has, derived from the wallet and the category's place in the template
 *
 * Seeding one wallet twice therefore writes the same rows rather than a second set of them, and two devices that both seed it collide on the primary key and settle by last-write-wins (docs/decisions.md)
 *
 * Every default is derived, not only the ones carrying a `key`: two of those are nested under parents that carry none, so deriving the leaves alone would still leave their parents duplicated
 *
 * @param path The template names from the root down to the category, joined by a slash
 */
export function defaultCategoryId(walletId: string, path: string): string {
  return uuidv5(walletId, `category:${path}`)
}

/**
 * How many levels of categories a wallet may have
 *
 * Deep enough to be worth having, shallow enough that a picker stays something you can navigate. The shipped defaults are exactly this deep
 */
export const MAX_CATEGORY_DEPTH = 3

/**
 * One category with the categories whose parent it is
 */
export interface CategoryNode extends schema.Category {
  children: CategoryNode[]
}

/**
 * `id` and every category above it, nearest first
 *
 * Stops at a category it has already passed, so a cycle is walked once instead of for ever. One can arrive from another device however carefully this one refuses to make one: `categoryId` is not a foreign key, nothing validates it on the way in, and the server leaves it unchecked (docs/decisions.md)
 */
export function categoryAncestors(
  byId: Map<string, schema.Category>,
  id: string,
): schema.Category[] {
  const line: schema.Category[] = []
  const seen = new Set<string>()
  let next: string | null = id
  while (next && !seen.has(next)) {
    const category = byId.get(next)
    if (!category) {
      break
    }
    seen.add(next)
    line.push(category)
    next = category.categoryId
  }
  return line
}

/**
 * Whether walking up from `id` leads back to `id`
 *
 * `categoryAncestors` stops before it repeats itself, so its result never shows the loop: a category on one has to be recognised by walking for it. A cycle that does not pass through `id` is not one of its own, and says nothing about where it sits
 */
export function onCategoryCycle(
  byId: Map<string, schema.Category>,
  id: string,
): boolean {
  const seen = new Set<string>([id])
  let next = byId.get(id)?.categoryId ?? null
  while (next) {
    if (next === id) {
      return true
    }
    if (seen.has(next)) {
      return false
    }
    seen.add(next)
    next = byId.get(next)?.categoryId ?? null
  }
  return false
}

/**
 * Which level `id` sits on, a root being the first
 */
export function categoryDepth(
  byId: Map<string, schema.Category>,
  id: string,
): number {
  return categoryAncestors(byId, id).length
}

/**
 * How many levels `id` takes up with everything under it, a category with no children taking one
 *
 * @param path The categories already passed on the way down, which a cycle would otherwise lead through for ever
 */
export function categoryHeight(
  categories: schema.Category[],
  id: string,
  path: ReadonlySet<string> = new Set(),
): number {
  if (path.has(id)) {
    return 0
  }
  const below = new Set(path).add(id)
  const children = categories.filter((category) => category.categoryId === id)
  return (
    1 +
    Math.max(
      0,
      ...children.map((child) => categoryHeight(categories, child.id, below)),
    )
  )
}

/**
 * The categories as a tree of parents and their children
 *
 * A category whose parent is not in `categories` is a root, the way a record whose category we don't hold is shown without one. So is one caught in a cycle, so that a hierarchy another device left in a bad state is on screen where the user can repair it rather than missing
 *
 * Every category given appears exactly once
 */
export function categoryTree(categories: schema.Category[]): CategoryNode[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const children = new Map<string, schema.Category[]>()
  const roots: schema.Category[] = []

  for (const category of categories) {
    const parent = category.categoryId
    // a category whose own line leads back to it has no parent to hang under
    if (!parent || !byId.has(parent) || onCategoryCycle(byId, category.id)) {
      roots.push(category)
      continue
    }
    children.set(parent, [...(children.get(parent) ?? []), category])
  }

  const build = (category: schema.Category): CategoryNode => ({
    ...category,
    children: (children.get(category.id) ?? []).map(build),
  })
  return roots.map(build)
}

/**
 * The categories `ids` names and every category under them
 *
 * An id no category of the wallet carries is in the result on its own, so narrowing a list to a category this device has since deleted leaves nothing rather than everything
 *
 * Walks with a seen set, so a cycle another device wrote is passed once instead of for ever
 */
export function categorySubtree(
  categories: schema.Category[],
  ids: string[],
): Set<string> {
  const children = new Map<string, string[]>()
  for (const category of categories) {
    const parent = category.categoryId
    if (parent) {
      children.set(parent, [...(children.get(parent) ?? []), category.id])
    }
  }

  const subtree = new Set<string>()
  const pending = [...ids]
  while (pending.length > 0) {
    const id = pending.pop()!
    if (subtree.has(id)) {
      continue
    }
    subtree.add(id)
    pending.push(...(children.get(id) ?? []))
  }
  return subtree
}

/**
 * The id of the wallet's category with `key`, or null when the wallet holds no category with it
 */
export async function findKeyedCategory(
  tx: LocalTx,
  walletId: string,
  key: string,
): Promise<string | null> {
  const [category] = await tx
    .select({ id: schema.categories.id })
    .from(schema.categories)
    .where(
      and(
        eq(schema.categories.walletId, walletId),
        not(schema.categories.deleted),
        eq(schema.categories.key, key),
      ),
    )
  return category?.id ?? null
}

/**
 * The category a record of a debt belongs to, which the direction the money moves decides: money leaving the wallet lends or repays, money arriving borrows or is repaid
 */
export async function debtCategory(
  tx: LocalTx,
  walletId: string,
  value: Money,
) {
  const key = moneyToNumber(value) < 0 ? DEBTS_PAID : DEBTS_RECEIVED
  const categoryId = await findKeyedCategory(tx, walletId, key)
  if (!categoryId) {
    throw new Error(
      `Wallet ${walletId} has no "${key}" category to book the debt's record under`,
    )
  }
  return categoryId
}

/**
 * What the user fills in for one category
 */
export interface CategoryInput {
  name: string
  color: string
  icon: string
  /**
   * The category this one hangs under, or null for a root
   */
  categoryId: string | null
}

/**
 * One category of the wallet, or a refusal naming what is wrong
 *
 * A missing row and a row that is there but unusable are told apart, since `categoryId` is not a foreign key and the database would accept either without a word
 */
async function loadCategory(tx: LocalTx, id: string): Promise<schema.Category> {
  const [category] = await tx
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, id))
  if (!category) {
    throw new Error(`No category ${id} in this device's copy of the wallet`)
  }
  return category
}

/**
 * Every category of `walletId` this device holds, deleted ones left out
 */
async function walletCategories(tx: LocalTx, walletId: string) {
  return tx
    .select()
    .from(schema.categories)
    .where(
      and(
        eq(schema.categories.walletId, walletId),
        not(schema.categories.deleted),
      ),
    )
}

/**
 * Check that `categoryId` can be the parent of something `height` levels tall
 */
async function assertParent(
  tx: LocalTx,
  walletId: string,
  categoryId: string | null,
  height: number,
) {
  if (!categoryId) {
    if (height > MAX_CATEGORY_DEPTH) {
      throw new Error(
        `A category ${height} levels tall does not fit in ${MAX_CATEGORY_DEPTH}`,
      )
    }
    return
  }
  const parent = await loadCategory(tx, categoryId)
  if (parent.walletId !== walletId) {
    throw new Error(`Category ${categoryId} belongs to another wallet`)
  }
  if (parent.deleted) {
    throw new Error(`Category ${categoryId} is deleted`)
  }
  const categories = await walletCategories(tx, walletId)
  const byId = new Map(categories.map((category) => [category.id, category]))
  const depth = categoryDepth(byId, categoryId) + height
  if (depth > MAX_CATEGORY_DEPTH) {
    throw new Error(
      `Hanging ${height} levels under category ${categoryId} would reach level ${depth}, past ${MAX_CATEGORY_DEPTH}`,
    )
  }
}

/**
 * Store a category inside a transaction the caller owns
 *
 * @returns The new category's id
 */
export async function insertCategory(
  tx: LocalTx,
  walletId: string,
  input: CategoryInput,
): Promise<string> {
  // a category with nothing under it yet takes one level
  await assertParent(tx, walletId, input.categoryId, 1)
  const id = crypto.randomUUID()
  await tx.insert(schema.categories).values({
    id,
    walletId,
    categoryId: input.categoryId,
    name: input.name,
    color: input.color,
    icon: input.icon,
    key: null,
  })
  return id
}

/**
 * Overwrite a category with what the user filled in, moving it and everything under it if the parent changed
 *
 * A category cannot be hung under itself or under anything already below it, which would cut the branch off from every root
 */
export async function moveCategory(
  tx: LocalTx,
  id: string,
  input: CategoryInput,
): Promise<void> {
  const category = await loadCategory(tx, id)
  if (input.categoryId !== category.categoryId) {
    if (input.categoryId === id) {
      throw new Error(`Category ${id} cannot be its own parent`)
    }
    const categories = await walletCategories(tx, category.walletId)
    const byId = new Map(categories.map((one) => [one.id, one]))
    if (
      input.categoryId &&
      categoryAncestors(byId, input.categoryId).some((one) => one.id === id)
    ) {
      throw new Error(
        `Category ${input.categoryId} is below category ${id}, which cannot hang under it`,
      )
    }
    await assertParent(
      tx,
      category.walletId,
      input.categoryId,
      categoryHeight(categories, id),
    )
  }
  await tx
    .update(schema.categories)
    .set({
      categoryId: input.categoryId,
      // the record list shows "Transfer" and "Transfer outside" for this category rather than its name, so the name is the app's and stays as the wallet was created with it
      name: category.key === TRANSFERS ? category.name : input.name,
      color: input.color,
      icon: input.icon,
    })
    .where(eq(schema.categories.id, id))
}

/**
 * Soft delete a category, moving everything filed under it to `destinationId`
 *
 * A record and a planned payment must each name a category, so deleting one without saying where its contents go would leave them pointing at a row every query filters out. Deleted records are moved too, so nothing at all is left pointing at it
 *
 * The categories directly under it move up to its own parent rather than into the destination: they are categories of their own, not contents, and moving them up can never breach the depth limit since they end up shallower than they were
 *
 * A category carrying a `key` is refused: code recognises those by it, and a wallet without them cannot book a transfer, an opening balance or a debt's record
 */
export async function removeCategory(
  tx: LocalTx,
  id: string,
  destinationId: string,
): Promise<void> {
  const category = await loadCategory(tx, id)
  if (category.key) {
    throw new Error(
      `Category ${id} is the wallet's "${category.key}" category, which it cannot be without`,
    )
  }
  if (category.deleted) {
    throw new Error(`Category ${id} is already deleted`)
  }
  if (destinationId === id) {
    throw new Error(`Category ${id} cannot be merged into itself`)
  }
  const destination = await loadCategory(tx, destinationId)
  if (destination.walletId !== category.walletId) {
    throw new Error(`Category ${destinationId} belongs to another wallet`)
  }
  if (destination.deleted) {
    throw new Error(`Category ${destinationId} is deleted`)
  }
  if (destination.key === TRANSFERS) {
    throw new Error(
      `Every record moved to category ${destinationId} would read as a transfer`,
    )
  }

  await tx
    .update(schema.records)
    .set({ categoryId: destinationId })
    .where(eq(schema.records.categoryId, id))
  await tx
    .update(schema.planned)
    .set({ categoryId: destinationId })
    .where(eq(schema.planned.categoryId, id))
  await tx
    .update(schema.categories)
    .set({ categoryId: category.categoryId })
    .where(eq(schema.categories.categoryId, id))
  await tx
    .update(schema.categories)
    .set({ deleted: true })
    .where(eq(schema.categories.id, id))
}

/**
 * Store a category
 *
 * @returns The new category's id
 */
export async function createCategory(walletId: string, input: CategoryInput) {
  return db.transaction((tx) => insertCategory(tx, walletId, input))
}

export async function updateCategory(id: string, input: CategoryInput) {
  await db.transaction((tx) => moveCategory(tx, id, input))
}

/**
 * Soft delete a category, moving everything filed under it to `destinationId`
 */
export async function deleteCategory(id: string, destinationId: string) {
  await db.transaction((tx) => removeCategory(tx, id, destinationId))
}
