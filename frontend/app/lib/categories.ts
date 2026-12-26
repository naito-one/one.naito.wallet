import { and, count, eq, inArray, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import { matchesSearch } from '~/utils'
import { moneyToNumber, type Money } from './money'
import { derivedId } from './uuid'

/**
 * Colour of a category an import creates. The same as the default Missing category
 */
export const NEW_CATEGORY_COLOR = '#707070'

/**
 * Icon of a category an import creates. The same as the default Missing category
 */
export const NEW_CATEGORY_ICON =
  'material-symbols:unknown-document-outline-rounded'

/**
 * Path of the default Missing category. Imports and category deletion fall back to it, so the user can't delete it
 */
export const MISSING_PATH = 'Others/Missing'

/**
 * Key of the category of transfers
 */
export const TRANSFERS = 'transfers'

/**
 * Key of the category of opening balances and balance corrections
 */
export const ADJUSTMENTS = 'adjustments'

/**
 * Key of the category of debt records where money leaves the wallet, like lending or repaying
 */
export const DEBTS_PAID = 'debts_paid'

/**
 * Key of the category of debt records where money arrives in the wallet, like borrowing or being repaid
 */
export const DEBTS_RECEIVED = 'debts_received'

/**
 * Keys of the categories every wallet has. The user can't delete them, and the code finds them by key because names are editable
 */
export const PROTECTED_KEYS = [
  TRANSFERS,
  ADJUSTMENTS,
  DEBTS_PAID,
  DEBTS_RECEIVED,
]

/**
 * Returns true if the record is a transfer
 *
 * The `transfers` category decides it, because a transfer leaving the wallet has no `transferId`. A paired record is a transfer too, even if we don't hold its category
 */
export function isTransfer(
  category: schema.Category | undefined,
  transferId: string | null,
): boolean {
  return category?.key === TRANSFERS || transferId !== null
}

/**
 * Get the categories the user can pick for a record
 *
 * The `transfers` category is left out. Transfers are made with the transfer actions
 */
export function recordCategories(
  categories: schema.Category[],
): schema.Category[] {
  return categories.filter((category) => category.key !== TRANSFERS)
}

/**
 * Get the categories that count as income or expenses, such as those a budget can count
 *
 * Transfers and adjustments are neither
 */
export function cashFlowCategories(
  categories: schema.Category[],
): schema.Category[] {
  return categories.filter(
    (category) => category.key !== TRANSFERS && category.key !== ADJUSTMENTS,
  )
}

/**
 * Get the category to store a record under. Undefined if there is none
 *
 * A transfer ignores the picked category. It keeps its stored category, because a wallet can have several `transfers` categories
 */
export function recordCategory(options: {
  /**
   * True if the record is a transfer
   */
  transfer: boolean
  /**
   * Stored category of the record. Null for a new record
   */
  stored: string | null
  /**
   * The wallet's `transfers` category
   */
  transfers: string | undefined
  /**
   * Category picked by the user
   */
  chosen: string | null
}): string | undefined {
  if (!options.transfer) {
    return options.chosen ?? undefined
  }
  return options.stored ?? options.transfers
}

/**
 * Category templates a new wallet can start from
 */
export const CATEGORY_TEMPLATES = ['personal', 'business', 'empty'] as const

export type CategoryTemplateName = (typeof CATEGORY_TEMPLATES)[number]

interface CategoryTemplate {
  /**
   * Key of the category's translated name, under `categories` in the locale files
   */
  nameKey: string
  /**
   * English name, stored in a new wallet. Part of the path the id is derived from, so changing it would change the id. A stored name equal to it is shown translated
   */
  name: string
  color: string
  icon: string
  key?: string
  /**
   * Path the id is derived from. Only set for a required category, so its id is the same in every template
   */
  path?: string
  children?: CategoryTemplate[]
}

// a required category has the same id and name in every template, so it keeps its path from the personal template
const TRANSFERS_CATEGORY: CategoryTemplate = {
  nameKey: 'required.transfers',
  name: 'Transfers',
  color: '#206270',
  icon: 'material-symbols:sync-alt-rounded',
  key: TRANSFERS,
  path: 'Transfers',
}

const ADJUSTMENTS_CATEGORY: CategoryTemplate = {
  nameKey: 'required.adjustments',
  name: 'Adjustments',
  color: '#6b6b6b',
  icon: 'material-symbols:tune-rounded',
  key: ADJUSTMENTS,
  path: 'Adjustments',
}

const DEBTS_PAID_CATEGORY: CategoryTemplate = {
  nameKey: 'required.loanInterests',
  name: 'Loan, interests',
  color: '#27b58d',
  icon: 'material-symbols:credit-card-outline',
  key: DEBTS_PAID,
  path: 'Financial expenses/Loan, interests',
}

const DEBTS_RECEIVED_CATEGORY: CategoryTemplate = {
  nameKey: 'required.lendingRenting',
  name: 'Lending, renting',
  color: '#f7d033',
  icon: 'material-symbols:credit-card-outline',
  key: DEBTS_RECEIVED,
  path: 'Income/Lending, renting',
}

const MISSING_CATEGORY: CategoryTemplate = {
  nameKey: 'required.missing',
  name: 'Missing',
  color: '#707070',
  icon: 'material-symbols:unknown-document-outline-rounded',
  path: MISSING_PATH,
}

const PERSONAL_CATEGORIES: CategoryTemplate[] = [
  TRANSFERS_CATEGORY,
  ADJUSTMENTS_CATEGORY,
  {
    nameKey: 'personal.foodDrinks',
    name: 'Food, drinks',
    color: '#bf1e4e',
    icon: 'material-symbols:restaurant-rounded',
    children: [
      {
        nameKey: 'personal.barCafe',
        name: 'Bar, cafe',
        color: '#bf1e4e',
        icon: 'material-symbols:wine-bar-outline-rounded',
      },
      {
        nameKey: 'personal.groceries',
        name: 'Groceries',
        color: '#bf1e4e',
        icon: 'material-symbols:grocery-outline',
      },
      {
        nameKey: 'personal.restaurantFastFood',
        name: 'Restaurant, fast-food',
        color: '#bf1e4e',
        icon: 'material-symbols:lunch-dining-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.shopping',
    name: 'Shopping',
    color: '#23a3c6',
    icon: 'material-symbols:shopping-bag-outline',
    children: [
      {
        nameKey: 'personal.clothesShoes',
        name: 'Clothes, shoes',
        color: '#23a3c6',
        icon: 'material-symbols:apparel-outline',
      },
      {
        nameKey: 'personal.electronicsAccessories',
        name: 'Electronics, accessories',
        color: '#23a3c6',
        icon: 'material-symbols:devices-other-outline-rounded',
      },
      {
        nameKey: 'personal.homeGarden',
        name: 'Home, garden',
        color: '#23a3c6',
        icon: 'material-symbols:home-and-garden-outline-rounded',
      },
      {
        nameKey: 'personal.petsAnimals',
        name: 'Pets, animals',
        color: '#23a3c6',
        icon: 'material-symbols:pets',
      },
      {
        nameKey: 'personal.stationeryTools',
        name: 'Stationery, tools',
        color: '#23a3c6',
        icon: 'material-symbols:square-foot',
      },
    ],
  },
  {
    nameKey: 'personal.housing',
    name: 'Housing',
    color: '#d6ae42',
    icon: 'material-symbols:cottage-outline-rounded',
    children: [
      {
        nameKey: 'personal.energyUtilities',
        name: 'Energy, utilities',
        color: '#d6ae42',
        icon: 'material-symbols:bolt-outline-rounded',
      },
      {
        nameKey: 'personal.maintenanceRepairs',
        name: 'Maintenance, repairs',
        color: '#d6ae42',
        icon: 'material-symbols:construction-rounded',
      },
      {
        nameKey: 'personal.mortgage',
        name: 'Mortgage',
        color: '#d6ae42',
        icon: 'material-symbols:real-estate-agent-outline-rounded',
      },
      {
        nameKey: 'personal.propertyInsurance',
        name: 'Property insurance',
        color: '#d6ae42',
        icon: 'material-symbols:shield-with-house-outline-rounded',
      },
      {
        nameKey: 'personal.rent',
        name: 'Rent',
        color: '#d6ae42',
        icon: 'material-symbols:key-outline-rounded',
      },
      {
        nameKey: 'personal.services',
        name: 'Services',
        color: '#d6ae42',
        icon: 'material-symbols:mop-outline',
      },
    ],
  },
  {
    nameKey: 'personal.transportation',
    name: 'Transportation',
    color: '#899499',
    icon: 'material-symbols:directions-bus-outline-rounded',
    children: [
      {
        nameKey: 'personal.businessTrips',
        name: 'Business trips',
        color: '#899499',
        icon: 'material-symbols:work-outline',
      },
      {
        nameKey: 'personal.longDistance',
        name: 'Long distance',
        color: '#899499',
        icon: 'material-symbols:travel-rounded',
      },
      {
        nameKey: 'personal.publicTransport',
        name: 'Public transport',
        color: '#899499',
        icon: 'material-symbols:train-outline-rounded',
      },
      {
        nameKey: 'personal.taxi',
        name: 'Taxi',
        color: '#899499',
        icon: 'material-symbols:local-taxi-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.vehicle',
    name: 'Vehicle',
    color: '#cf22d8',
    icon: 'material-symbols:directions-car-outline-rounded',
    children: [
      {
        nameKey: 'personal.fuelElectricity',
        name: 'Fuel, electricity',
        color: '#cf22d8',
        icon: 'material-symbols:ev-station-outline-rounded',
      },
      {
        nameKey: 'personal.leasing',
        name: 'Leasing',
        color: '#cf22d8',
        icon: 'material-symbols:payments-outline-rounded',
      },
      {
        nameKey: 'personal.parking',
        name: 'Parking',
        color: '#cf22d8',
        icon: 'material-symbols:local-parking-rounded',
      },
      {
        nameKey: 'personal.rentals',
        name: 'Rentals',
        color: '#cf22d8',
        icon: 'material-symbols:car-rental-outline-rounded',
      },
      {
        nameKey: 'personal.vehicleInsurance',
        name: 'Vehicle insurance',
        color: '#cf22d8',
        icon: 'material-symbols:contract-outline-rounded',
      },
      {
        nameKey: 'personal.vehicleMaintenance',
        name: 'Vehicle maintenance',
        color: '#cf22d8',
        icon: 'material-symbols:build-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.lifeEntertainment',
    name: 'Life, entertainement',
    color: '#7bc944',
    icon: 'material-symbols:boy-rounded',
    children: [
      {
        nameKey: 'personal.activeSportFitness',
        name: 'Active sport, fitness',
        color: '#7bc944',
        icon: 'material-symbols:fitness-center-rounded',
      },
      {
        nameKey: 'personal.booksAudioSubscriptions',
        name: 'Books, audio, subscriptions',
        color: '#7bc944',
        icon: 'material-symbols:book-2-outline-rounded',
      },
      {
        nameKey: 'personal.charityGifts',
        name: 'Charity, gifts',
        color: '#7bc944',
        icon: 'material-symbols:featured-seasonal-and-gifts-rounded',
      },
      {
        nameKey: 'personal.cultureSportEvents',
        name: 'Culture, sport events',
        color: '#7bc944',
        icon: 'material-symbols:sign-language-outline-rounded',
      },
      {
        nameKey: 'personal.educationDevelopment',
        name: 'Education, development',
        color: '#7bc944',
        icon: 'material-symbols:school-outline-rounded',
      },
      {
        nameKey: 'personal.healthCareDoctor',
        name: 'Health care, doctor',
        color: '#7bc944',
        icon: 'material-symbols:health-and-safety-outline-rounded',
      },
      {
        nameKey: 'personal.hobbies',
        name: 'Hobbies',
        color: '#7bc944',
        icon: 'material-symbols:favorite-outline-rounded',
      },
      {
        nameKey: 'personal.holidayTripsHotels',
        name: 'Holiday, trips, hotels',
        color: '#7bc944',
        icon: 'material-symbols:your-trips-outline-rounded',
      },
      {
        nameKey: 'personal.lifeEvents',
        name: 'Life events',
        color: '#7bc944',
        icon: 'material-symbols:cake-outline-rounded',
      },
      {
        nameKey: 'personal.lotteryGambling',
        name: 'Lottery, gambling',
        color: '#7bc944',
        icon: 'material-symbols:casino-outline',
      },
      {
        nameKey: 'personal.tvStreaming',
        name: 'TV, streaming',
        color: '#7bc944',
        icon: 'material-symbols:tv-gen-outline-rounded',
      },
      {
        nameKey: 'personal.wellnessBeauty',
        name: 'Wellness, beauty',
        color: '#7bc944',
        icon: 'material-symbols:health-and-beauty-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.communicationPc',
    name: 'Communication, PC',
    color: '#444ea3',
    icon: 'material-symbols:desktop-windows-outline-rounded',
    children: [
      {
        nameKey: 'personal.internet',
        name: 'Internet',
        color: '#444ea3',
        icon: 'material-symbols:wifi-rounded',
      },
      {
        nameKey: 'personal.phoneCellPhone',
        name: 'Phone, cell phone',
        color: '#444ea3',
        icon: 'material-symbols:call-outline',
      },
      {
        nameKey: 'personal.postalServices',
        name: 'Postal services',
        color: '#444ea3',
        icon: 'material-symbols:mail-outline-rounded',
      },
      {
        nameKey: 'personal.softwareAppsGames',
        name: 'Software, apps, games',
        color: '#444ea3',
        icon: 'material-symbols:deployed-code-update-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.financialExpenses',
    name: 'Financial expenses',
    color: '#27b58d',
    icon: 'material-symbols:payments-outline-rounded',
    children: [
      {
        nameKey: 'personal.advisory',
        name: 'Advisory',
        color: '#27b58d',
        icon: 'material-symbols:partner-exchange-outline-rounded',
      },
      {
        nameKey: 'personal.chargesFees',
        name: 'Charges, Fees',
        color: '#27b58d',
        icon: 'material-symbols:toll-outline-rounded',
      },
      {
        nameKey: 'personal.fines',
        name: 'Fines',
        color: '#27b58d',
        icon: 'material-symbols:gavel-rounded',
      },
      {
        nameKey: 'personal.insurances',
        name: 'Insurances',
        color: '#27b58d',
        icon: 'material-symbols:contract-outline-rounded',
      },
      DEBTS_PAID_CATEGORY,
      {
        nameKey: 'personal.taxes',
        name: 'Taxes',
        color: '#27b58d',
        icon: 'material-symbols:send-money-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.investments',
    name: 'Investments',
    color: '#d63956',
    icon: 'material-symbols:currency-exchange-rounded',
    children: [
      {
        nameKey: 'personal.collections',
        name: 'Collections',
        color: '#d63956',
        icon: 'material-symbols:apps',
      },
      {
        nameKey: 'personal.financialInvestments',
        name: 'Financial investments',
        color: '#d63956',
        icon: 'material-symbols:finance-mode-rounded',
      },
      {
        nameKey: 'personal.realty',
        name: 'Realty',
        color: '#d63956',
        icon: 'material-symbols:apartment-rounded',
      },
      {
        nameKey: 'personal.savings',
        name: 'Savings',
        color: '#d63956',
        icon: 'material-symbols:savings-outline-rounded',
      },
      {
        nameKey: 'personal.vehiclesChattels',
        name: 'Vehicles, chattels',
        color: '#d63956',
        icon: 'material-symbols:garage-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.income',
    name: 'Income',
    color: '#f7d033',
    icon: 'material-symbols:finance-chip-outline',
    children: [
      {
        nameKey: 'personal.checksCoupons',
        name: 'Checks, coupons',
        color: '#f7d033',
        icon: 'material-symbols:checkbook-outline-rounded',
      },
      {
        nameKey: 'personal.duesGrants',
        name: 'Dues, grants',
        color: '#f7d033',
        icon: 'material-symbols:verified-outline-rounded',
      },
      {
        nameKey: 'personal.gifts',
        name: 'Gifts',
        color: '#f7d033',
        icon: 'material-symbols:featured-seasonal-and-gifts-rounded',
      },
      {
        nameKey: 'personal.interestsDividends',
        name: 'Interests, dividends',
        color: '#f7d033',
        icon: 'material-symbols:request-quote-outline-rounded',
      },
      DEBTS_RECEIVED_CATEGORY,
      {
        nameKey: 'personal.incomeLotteryGambling',
        name: 'Lottery, gambling',
        color: '#f7d033',
        icon: 'material-symbols:casino-outline',
      },
      {
        nameKey: 'personal.refunds',
        name: 'Refunds (tax, purchase)',
        color: '#f7d033',
        icon: 'material-symbols:undo-rounded',
      },
      {
        nameKey: 'personal.rentalIncome',
        name: 'Rental income',
        color: '#f7d033',
        icon: 'material-symbols:wifi-home-outline-rounded',
      },
      {
        nameKey: 'personal.sale',
        name: 'Sale',
        color: '#f7d033',
        icon: 'material-symbols:package-2-outline',
      },
      {
        nameKey: 'personal.wageInvoices',
        name: 'Wage, invoices',
        color: '#f7d033',
        icon: 'material-symbols:money-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'personal.others',
    name: 'Others',
    color: '#707070',
    icon: 'material-symbols:other-admission-outline-rounded',
    children: [MISSING_CATEGORY],
  },
]

/**
 * Categories of a business, after the default categories of BudgetBakers' Board
 */
const BUSINESS_CATEGORIES: CategoryTemplate[] = [
  TRANSFERS_CATEGORY,
  ADJUSTMENTS_CATEGORY,
  {
    nameKey: 'business.salesRevenue',
    name: 'Sales revenue',
    color: '#4caf50',
    icon: 'material-symbols:storefront-outline-rounded',
    children: [
      {
        nameKey: 'business.products',
        name: 'Products',
        color: '#4caf50',
        icon: 'material-symbols:inventory-2-outline-rounded',
      },
      {
        nameKey: 'business.services',
        name: 'Services',
        color: '#4caf50',
        icon: 'material-symbols:design-services-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.otherRevenue',
    name: 'Other revenue',
    color: '#00a152',
    icon: 'material-symbols:payments-outline-rounded',
    children: [
      {
        nameKey: 'business.interestCapitalGains',
        name: 'Interest, capital gains',
        color: '#00a152',
        icon: 'material-symbols:percent-rounded',
      },
      {
        nameKey: 'business.miscellaneousRevenue',
        name: 'Miscellaneous revenue',
        color: '#00a152',
        icon: 'material-symbols:add-card-outline-rounded',
      },
      {
        nameKey: 'business.refunds',
        name: 'Refunds (tax)',
        color: '#00a152',
        icon: 'material-symbols:undo-rounded',
      },
    ],
  },
  {
    nameKey: 'business.newFunding',
    name: 'New funding',
    color: '#00a99d',
    icon: 'material-symbols:account-balance-outline-rounded',
    children: [
      {
        nameKey: 'business.newEquityInvestments',
        name: 'New equity investments',
        color: '#00a99d',
        icon: 'material-symbols:trending-up-rounded',
      },
      { ...DEBTS_RECEIVED_CATEGORY, color: '#00a99d' },
      {
        nameKey: 'business.newNotesBonds',
        name: 'New notes, bonds',
        color: '#00a99d',
        icon: 'material-symbols:receipt-long-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.spaceEquipment',
    name: 'Space, equipment',
    color: '#9c4dff',
    icon: 'material-symbols:apartment-rounded',
    children: [
      {
        nameKey: 'business.equipmentRent',
        name: 'Equipment rent, leasing',
        color: '#9c4dff',
        icon: 'material-symbols:tools-installation-kit-outline',
      },
      {
        nameKey: 'business.repairsMaintenance',
        name: 'Repairs, maintenance',
        color: '#9c4dff',
        icon: 'material-symbols:construction-rounded',
      },
      {
        nameKey: 'business.spaceRent',
        name: 'Space rent',
        color: '#9c4dff',
        icon: 'material-symbols:real-estate-agent-outline-rounded',
      },
      {
        nameKey: 'business.utilities',
        name: 'Utilities',
        color: '#9c4dff',
        icon: 'material-symbols:bolt-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.payrollTravel',
    name: 'Payroll, travel',
    color: '#1976d2',
    icon: 'material-symbols:groups-outline-rounded',
    children: [
      {
        nameKey: 'business.contractors',
        name: 'Contractors',
        color: '#1976d2',
        icon: 'material-symbols:engineering-outline-rounded',
      },
      {
        nameKey: 'business.educationTeamEvents',
        name: 'Education, team events',
        color: '#1976d2',
        icon: 'material-symbols:school-outline-rounded',
      },
      {
        nameKey: 'business.employees',
        name: 'Employees',
        color: '#1976d2',
        icon: 'material-symbols:badge-outline-rounded',
      },
      {
        nameKey: 'business.travelExpenses',
        name: 'Travel expenses',
        color: '#1976d2',
        icon: 'material-symbols:flight-rounded',
      },
    ],
  },
  {
    nameKey: 'business.inventoryPurchase',
    name: 'Inventory purchase',
    color: '#039be5',
    icon: 'material-symbols:shelves-outline-rounded',
    children: [
      {
        nameKey: 'business.goodsForSale',
        name: 'Goods for sale',
        color: '#039be5',
        icon: 'material-symbols:package-2-outline',
      },
      {
        nameKey: 'business.material',
        name: 'Material',
        color: '#039be5',
        icon: 'material-symbols:layers-outline-rounded',
      },
      {
        nameKey: 'business.otherSupplies',
        name: 'Other supplies',
        color: '#039be5',
        icon: 'material-symbols:category-outline-rounded',
      },
      {
        nameKey: 'business.parts',
        name: 'Parts',
        color: '#039be5',
        icon: 'material-symbols:settings-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.operationalServices',
    name: 'Operational services',
    color: '#f59e0b',
    icon: 'material-symbols:manufacturing-rounded',
    children: [
      {
        nameKey: 'business.customerServices',
        name: 'Customer services',
        color: '#f59e0b',
        icon: 'material-symbols:support-agent-rounded',
      },
      {
        nameKey: 'business.logisticsServices',
        name: 'Logistics services',
        color: '#f59e0b',
        icon: 'material-symbols:local-shipping-outline-rounded',
      },
      {
        nameKey: 'business.marketingSalesServices',
        name: 'Marketing, sales services',
        color: '#f59e0b',
        icon: 'material-symbols:campaign-outline-rounded',
      },
      {
        nameKey: 'business.operationsComputingServices',
        name: 'Operations, computing services',
        color: '#f59e0b',
        icon: 'material-symbols:dns-outline',
      },
      {
        nameKey: 'business.otherKeyServices',
        name: 'Other key services',
        color: '#f59e0b',
        icon: 'material-symbols:key-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.otherBillsCharges',
    name: 'Other bills, charges',
    color: '#f4511e',
    icon: 'material-symbols:request-quote-outline-rounded',
    children: [
      {
        nameKey: 'business.accountingLegalServices',
        name: 'Accounting, legal services',
        color: '#f4511e',
        icon: 'material-symbols:balance-rounded',
      },
      {
        nameKey: 'business.interestChargesInsurance',
        name: 'Interest, charges, insurance',
        color: '#f4511e',
        icon: 'material-symbols:shield-outline-rounded',
      },
      {
        nameKey: 'business.otherAdminExpenses',
        name: 'Other admin expenses',
        color: '#f4511e',
        icon: 'material-symbols:list-alt-outline-rounded',
      },
      {
        nameKey: 'business.softwareTelecom',
        name: 'Software, telecom',
        color: '#f4511e',
        icon: 'material-symbols:cell-tower-rounded',
      },
      {
        nameKey: 'business.taxes',
        name: 'Taxes',
        color: '#f4511e',
        icon: 'material-symbols:gavel-rounded',
      },
    ],
  },
  {
    nameKey: 'business.loansRepayment',
    name: 'Loans repayment',
    color: '#d84315',
    icon: 'material-symbols:account-balance-wallet-outline',
    children: [
      { ...DEBTS_PAID_CATEGORY, color: '#d84315' },
      {
        nameKey: 'business.notesBonds',
        name: 'Notes, bonds',
        color: '#d84315',
        icon: 'material-symbols:receipt-long-outline-rounded',
      },
    ],
  },
  {
    nameKey: 'business.assetsPurchase',
    name: 'Assets purchase',
    color: '#e91e63',
    icon: 'material-symbols:shopping-cart-outline-rounded',
    children: [
      {
        nameKey: 'business.equipmentTools',
        name: 'Equipment, tools',
        color: '#e91e63',
        icon: 'material-symbols:tools-power-drill-outline',
      },
      {
        nameKey: 'business.informationTechnology',
        name: 'Information technology',
        color: '#e91e63',
        icon: 'material-symbols:computer-outline-rounded',
      },
      {
        nameKey: 'business.licences',
        name: 'Licences',
        color: '#e91e63',
        icon: 'material-symbols:license-outline-rounded',
      },
      {
        nameKey: 'business.machinesVehicles',
        name: 'Machines, vehicles',
        color: '#e91e63',
        icon: 'material-symbols:directions-car-outline-rounded',
      },
      {
        nameKey: 'business.propertyFurniture',
        name: 'Property, furniture',
        color: '#e91e63',
        icon: 'material-symbols:chair-outline',
      },
    ],
  },
  MISSING_CATEGORY,
]

/**
 * Only the categories every wallet needs
 */
const EMPTY_CATEGORIES: CategoryTemplate[] = [
  TRANSFERS_CATEGORY,
  ADJUSTMENTS_CATEGORY,
  DEBTS_PAID_CATEGORY,
  DEBTS_RECEIVED_CATEGORY,
  MISSING_CATEGORY,
]

/**
 * Default category with the path its id derives from
 */
interface FlatDefault {
  path: string
  parentPath: string | null
  template: CategoryTemplate
}

/**
 * Flatten a template, parents first so a parent is inserted before its children
 */
function flatten(nodes: CategoryTemplate[]): FlatDefault[] {
  const flat: FlatDefault[] = []
  const walk = (nodes: CategoryTemplate[], parentPath: string | null) => {
    for (const node of nodes) {
      if (node.name.includes('/')) {
        // the id is derived from the names joined by slashes, so a slash in a name could collide with another path
        throw new Error(
          `Default category "${node.name}" cannot have a slash in its name`,
        )
      }
      const path =
        node.path ?? (parentPath ? `${parentPath}/${node.name}` : node.name)
      flat.push({ path, parentPath, template: node })
      walk(node.children ?? [], path)
    }
  }
  walk(nodes, null)
  return flat
}

const FLAT_TEMPLATES: Readonly<Record<CategoryTemplateName, FlatDefault[]>> = {
  personal: flatten(PERSONAL_CATEGORIES),
  business: flatten(BUSINESS_CATEGORIES),
  empty: flatten(EMPTY_CATEGORIES),
}

/**
 * Paths of each template's categories, parents first
 *
 * An importer maps its category names to these paths, then gets the ids with `defaultCategoryId`
 */
export const CATEGORY_PATHS: Readonly<
  Record<CategoryTemplateName, readonly string[]>
> = {
  personal: FLAT_TEMPLATES.personal.map((entry) => entry.path),
  business: FLAT_TEMPLATES.business.map((entry) => entry.path),
  empty: FLAT_TEMPLATES.empty.map((entry) => entry.path),
}

/**
 * Paths of the default categories of every template
 */
export const DEFAULT_CATEGORY_PATHS: readonly string[] = [
  ...new Set(Object.values(CATEGORY_PATHS).flat()),
]

/**
 * Paths of the keyed default categories, by key. The same in every template
 */
export const KEYED_CATEGORY_PATHS: Readonly<Record<string, string>> =
  Object.fromEntries(
    [
      TRANSFERS_CATEGORY,
      ADJUSTMENTS_CATEGORY,
      DEBTS_PAID_CATEGORY,
      DEBTS_RECEIVED_CATEGORY,
    ].map((category) => [category.key!, category.path!]),
  )

/**
 * Get the rows of a template's categories for a new wallet, parents first
 */
export function defaultCategoryRows(
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  template: CategoryTemplateName = 'personal',
) {
  return FLAT_TEMPLATES[template].map(({ path, parentPath, template }) => ({
    id: defaultCategoryId(wallet.idKey, path),
    walletId: wallet.id,
    categoryId:
      parentPath === null ? null : defaultCategoryId(wallet.idKey, parentPath),
    name: template.name,
    color: template.color,
    icon: template.icon,
    key: template.key ?? null,
  }))
}

/**
 * Store a template's categories for a new wallet, inside the caller's transaction
 */
export async function insertDefaultCategories(
  tx: LocalTx,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  template: CategoryTemplateName = 'personal',
) {
  await tx
    .insert(schema.categories)
    .values(defaultCategoryRows(wallet, template))
}

/**
 * Get the id of a default category, derived from the wallet's `idKey` and the category's path
 *
 * Two devices seeding the same wallet write the same rows instead of duplicates
 *
 * @param idKey `idKey` of the wallet
 * @param path English names from the root down to the category, joined by slashes, or the path a required category keeps in every template
 */
export function defaultCategoryId(idKey: Uint8Array, path: string): string {
  return derivedId(idKey, `category:${path}`)
}

/**
 * Fields of a category that decide which name the app shows for it
 */
type CategoryNaming = Pick<schema.Category, 'id' | 'name'> & {
  key?: string | null
}

/**
 * English name and translation key of a default category
 */
export type DefaultName = Pick<CategoryTemplate, 'name' | 'nameKey'>

/**
 * Get the default names of every template's categories, by their id in a wallet
 */
export function defaultNames(idKey: Uint8Array): Map<string, DefaultName> {
  return new Map(
    Object.values(FLAT_TEMPLATES)
      .flat()
      .map(({ path, template }) => [
        defaultCategoryId(idKey, path),
        { name: template.name, nameKey: template.nameKey },
      ]),
  )
}

/**
 * Get the default name a category still has. Undefined for a category the user named, and for one of their own
 *
 * The transfers category always has its default name: records show "Transfer" instead of it, so the user can't rename it
 *
 * @param defaults `defaultNames` of the category's wallet
 */
export function defaultNameOf(
  category: CategoryNaming,
  defaults: Map<string, DefaultName>,
): DefaultName | undefined {
  const named = defaults.get(category.id)
  return category.key === TRANSFERS || named?.name === category.name
    ? named
    : undefined
}

/**
 * Get the name the app shows for a category: its default name in the user's language while it keeps it, else the name the user gave it
 *
 * @param defaults `defaultNames` of the category's wallet
 * @param t Translates a key of the locale files
 */
export function shownCategoryName(
  category: CategoryNaming,
  defaults: Map<string, DefaultName>,
  t: (key: string) => string,
): string {
  const named = defaultNameOf(category, defaults)
  return named ? t(`categories.${named.nameKey}`) : category.name
}

/**
 * Maximum number of category levels
 */
// keeps the picker easy to navigate. the default categories use all 3 levels
export const MAX_CATEGORY_DEPTH = 3

/**
 * Category with its children
 */
export interface CategoryNode extends schema.Category {
  children: CategoryNode[]
}

/**
 * Get `id` and its ancestors, nearest first
 *
 * Stops when a category repeats. Another device can sync a cycle, because nothing validates `categoryId`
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
 * Returns true if `id` is its own ancestor
 *
 * False if the ancestors only lead into a cycle that doesn't contain `id`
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
 * Get the level of `id`. A root is level 1
 */
export function categoryDepth(
  byId: Map<string, schema.Category>,
  id: string,
): number {
  return categoryAncestors(byId, id).length
}

/**
 * Get how many levels `id` and its descendants take. A category without children takes 1
 *
 * @param path Categories already visited, to stop on a cycle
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
 * Get the categories as a tree. Each category appears exactly once
 *
 * A category with an unknown parent or on a cycle becomes a root, so the user can still see and fix it
 */
export function categoryTree(categories: schema.Category[]): CategoryNode[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const children = new Map<string, schema.Category[]>()
  const roots: schema.Category[] = []

  for (const category of categories) {
    const parent = category.categoryId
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
 * Get the categories whose name matches `search`, and their ancestors. The ancestors keep each match at its place in `categoryTree`
 */
export function categoriesMatching(
  categories: schema.Category[],
  search: string,
): schema.Category[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const kept = new Set(
    categories
      .filter((category) => matchesSearch(search, [category.name]))
      .flatMap((category) => categoryAncestors(byId, category.id)),
  )
  return categories.filter((category) => kept.has(category))
}

/**
 * Get `ids` and all their descendants. Safe on cycles
 *
 * Unknown ids are kept, so filtering on a deleted category matches nothing instead of everything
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
 * Get the id of the wallet's category with `key`. Null if there is none
 */
export async function findKeyedCategory(
  tx: LocalDb | LocalTx,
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
 * Get the key of the category of a debt record: `debts_paid` for money leaving the wallet, `debts_received` for money arriving
 */
export function debtCategoryKey(value: Money) {
  return moneyToNumber(value) < 0 ? DEBTS_PAID : DEBTS_RECEIVED
}

/**
 * Get the category of a debt record, see `debtCategoryKey`
 */
export async function debtCategory(
  tx: LocalTx,
  walletId: string,
  value: Money,
) {
  const key = debtCategoryKey(value)
  const categoryId = await findKeyedCategory(tx, walletId, key)
  if (!categoryId) {
    throw new Error(
      `Wallet ${walletId} has no "${key}" category to book the debt's record under`,
    )
  }
  return categoryId
}

/**
 * Form values of a category
 */
export interface CategoryInput {
  name: string
  color: string
  icon: string
  /**
   * Parent category. Null for a root
   */
  categoryId: string | null
}

/**
 * Get a category, including a deleted one
 *
 * @throws Error if this device doesn't hold it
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
 * Get the categories of `walletId`, without deleted ones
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
 * Check that `categoryId` can be the parent of a branch `height` levels tall
 *
 * @throws Error if the parent is deleted, in another wallet, or the branch would be too deep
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
 * Store a category inside the caller's transaction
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
 * Update a category inside the caller's transaction. Changing the parent moves its descendants too
 *
 * @throws Error if the new parent is the category itself or one of its descendants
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
      // the transfers category isn't renamed, because the record list shows its own labels instead
      name: category.key === TRANSFERS ? category.name : input.name,
      color: input.color,
      icon: input.icon,
    })
    .where(eq(schema.categories.id, id))
}

/**
 * Count the records, planned payments and budgets filed under `ids`, without deleted ones
 */
export async function categoryContents(
  tx: LocalDb | LocalTx,
  ids: string[],
): Promise<{ records: number; planned: number; budgets: number }> {
  const [records] = await tx
    .select({ count: count() })
    .from(schema.records)
    .where(
      and(inArray(schema.records.categoryId, ids), not(schema.records.deleted)),
    )
  const [planned] = await tx
    .select({ count: count() })
    .from(schema.planned)
    .where(
      and(inArray(schema.planned.categoryId, ids), not(schema.planned.deleted)),
    )
  const [budgets] = await tx
    .select({ count: count() })
    .from(schema.budgets)
    .where(
      and(inArray(schema.budgets.categoryId, ids), not(schema.budgets.deleted)),
    )
  return {
    records: records?.count ?? 0,
    planned: planned?.count ?? 0,
    budgets: budgets?.count ?? 0,
  }
}

/**
 * Soft delete a category and every category under it, inside the caller's transaction
 *
 * The records, planned payments and budgets of the branch move to `destinationId`, deleted ones included. Without a destination, the deleted ones stay where they are
 *
 * @param destinationId Null when the branch holds no record, planned payment or budget
 * @throws Error if the branch holds a category with a `key` or the Missing category, or the destination is invalid or missing
 */
export async function removeCategory(
  tx: LocalTx,
  id: string,
  destinationId: string | null,
): Promise<void> {
  const category = await loadCategory(tx, id)
  if (category.deleted) {
    throw new Error(`Category ${id} is already deleted`)
  }
  if (destinationId === id) {
    throw new Error(`Category ${id} cannot be merged into itself`)
  }
  const categories = await walletCategories(tx, category.walletId)
  const subtree = categorySubtree(categories, [id])
  const [wallet] = await tx
    .select({ idKey: schema.wallets.idKey })
    .from(schema.wallets)
    .where(eq(schema.wallets.id, category.walletId))
  const missingId = wallet && defaultCategoryId(wallet.idKey, MISSING_PATH)
  const required = categories.find(
    (one) => subtree.has(one.id) && (one.key || one.id === missingId),
  )
  if (required) {
    throw new Error(
      `Category ${required.id} is one the wallet cannot be without`,
    )
  }
  const branch = [...subtree]

  if (destinationId === null) {
    const contents = await categoryContents(tx, branch)
    if (Object.values(contents).some((held) => held > 0)) {
      throw new Error(
        `Category ${id} needs a destination for what its branch holds`,
      )
    }
  } else {
    if (branch.includes(destinationId)) {
      throw new Error(
        `Category ${destinationId} is inside the branch of category ${id}, which is deleted`,
      )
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
      .where(inArray(schema.records.categoryId, branch))
    await tx
      .update(schema.planned)
      .set({ categoryId: destinationId })
      .where(inArray(schema.planned.categoryId, branch))
    await tx
      .update(schema.budgets)
      .set({ categoryId: destinationId })
      .where(inArray(schema.budgets.categoryId, branch))
  }

  await tx
    .update(schema.categories)
    .set({ deleted: true })
    .where(inArray(schema.categories.id, branch))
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
 * Soft delete a category and its branch, moving everything filed under them to `destinationId`
 */
export async function deleteCategory(id: string, destinationId: string | null) {
  await db.transaction((tx) => removeCategory(tx, id, destinationId))
}
