import { and, eq, not } from 'drizzle-orm'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { moneyToNumber, type Money } from './money'

/**
 * The category every half of a transfer belongs to
 */
export const TRANSFERS = 'transfers'

/**
 * The category an opening balance and a correction against a real-world statement belong to (docs/architecture.md)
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
 * Store the categories a new wallet starts with, parents before their children
 *
 * Runs inside the transaction that creates the wallet, so a wallet never exists without the categories a record needs
 */
export async function insertDefaultCategories(tx: LocalTx, walletId: string) {
  const rows: (typeof schema.categories.$inferInsert)[] = []
  const flatten = (nodes: CategoryTemplate[], categoryId: string | null) => {
    for (const node of nodes) {
      const id = crypto.randomUUID()
      rows.push({
        id,
        walletId,
        categoryId,
        name: node.name,
        color: node.color,
        icon: node.icon,
        key: node.key ?? null,
      })
      flatten(node.children ?? [], id)
    }
  }
  flatten(DEFAULT_CATEGORIES, null)
  await tx.insert(schema.categories).values(rows)
}

/**
 * One category with the categories whose parent it is
 */
export interface CategoryNode extends schema.Category {
  children: schema.Category[]
}

/**
 * The categories as a tree of parents and their children
 *
 * A category whose parent is not in `categories` is a root, the way a record whose category we don't hold is shown without one (docs/architecture.md)
 *
 * TODO: handle arbitrary category depth. we cannot know the depth of the tree, so this shows two levels
 */
export function categoryTree(categories: schema.Category[]): CategoryNode[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  return categories
    .filter(
      (category) => !category.categoryId || !byId.has(category.categoryId),
    )
    .map((root) => ({
      ...root,
      children: categories.filter(
        (category) => category.categoryId === root.id,
      ),
    }))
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
