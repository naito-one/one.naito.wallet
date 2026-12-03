import type * as schema from '~/db/schema'
import { DEFAULT_ACCOUNT_COLOR } from '../accounts'
import { DEFAULT_CURRENCY, parseCurrency } from '../currencies'
import {
  ADJUSTMENTS,
  DEBTS_PAID,
  DEBTS_RECEIVED,
  defaultCategoryId,
  defaultCategoryRows,
  KEYED_CATEGORY_PATHS,
  MAX_CATEGORY_DEPTH,
  TRANSFERS,
} from '../categories'
import { labelColor } from '../labels'
import type { Money } from '../money'
import { deviceZone, normaliseRule, occurrenceId } from '../recurrence'
import { newIdKey } from '../uuid'
import {
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import {
  RANDOM_IDS,
  type IdSource,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'
import { accountCurrencies } from './rows'

/**
 * Path of the default category for each budgetbakers `envelopeId`
 *
 * budgetbakers names a category in the account's language and renames it between versions, but its `envelopeId` stays the same. Business and system envelopes are missing, because we only ship the personal template
 */
// read from the web app's bundle. the comments are budgetbakers' English names
export const ENVELOPE_PATHS: Readonly<Record<number, string>> = {
  1000: 'Food, drinks/Groceries', // Groceries
  1001: 'Food, drinks/Restaurant, fast-food', // Restaurant, fast-food
  1002: 'Food, drinks/Bar, cafe', // Bar, cafe
  1003: 'Food, drinks', // Food & Drinks
  2000: 'Shopping/Clothes, shoes', // Clothes & Footwear
  2001: 'Shopping', // Jewels, accessories
  2002: 'Life, entertainement/Wellness, beauty', // Health and beauty
  2003: 'Shopping', // Kids
  2004: 'Shopping/Home, garden', // Home, garden
  2005: 'Shopping/Pets, animals', // Pets, animals
  2006: 'Shopping/Electronics, accessories', // Electronics, accessories
  2007: 'Life, entertainement/Charity, gifts', // Gifts, joy
  2008: 'Shopping/Stationery, tools', // Stationery, tools
  2009: 'Life, entertainement', // Leisure time
  2010: 'Shopping', // Shopping
  2011: 'Life, entertainement/Health care, doctor', // Drug-store, chemist
  3000: 'Housing/Rent', // Rent
  3001: 'Housing/Mortgage', // Mortgage
  3002: 'Housing/Energy, utilities', // Energy, utilities
  3003: 'Housing/Services', // Services
  3004: 'Housing/Maintenance, repairs', // Maintenance, repairs
  3005: 'Housing', // Housing
  3010: 'Housing/Property insurance', // Property insurance
  4000: 'Transportation/Public transport', // Public transport
  4001: 'Transportation/Taxi', // Taxi
  4002: 'Transportation/Long distance', // Long distance
  4003: 'Transportation/Business trips', // Business trips
  4004: 'Transportation', // Transportation
  5000: 'Vehicle/Fuel, electricity', // Fuel
  5001: 'Vehicle/Parking', // Parking
  5002: 'Vehicle/Vehicle maintenance', // Vehicle maintenance
  5003: 'Vehicle/Rentals', // Rentals
  5004: 'Vehicle', // Vehicle
  5010: 'Vehicle/Vehicle insurance', // Vehicle insurance
  6000: 'Life, entertainement/Health care, doctor', // Health care, doctor
  6001: 'Life, entertainement/Wellness, beauty', // Wellness, beauty
  6002: 'Life, entertainement/Active sport, fitness', // Active sport, fitness
  6003: 'Life, entertainement/Culture, sport events', // Culture, sport events
  6004: 'Life, entertainement/Life events', // Life events
  6005: 'Life, entertainement/Hobbies', // Hobbies
  6006: 'Life, entertainement/Education, development', // Education, development
  6007: 'Life, entertainement/Books, audio, subscriptions', // Books, audio, subscriptions
  6008: 'Life, entertainement/TV, streaming', // TV, Streaming
  6009: 'Life, entertainement/Holiday, trips, hotels', // Holiday, trips, hotels
  6010: 'Life, entertainement/Charity, gifts', // Charity, gifts
  6011: 'Life, entertainement', // Alcohol, tobacco
  6012: 'Life, entertainement/Lottery, gambling', // Lottery, gambling
  6013: 'Life, entertainement', // Life & Entertainment
  7001: 'Communication, PC/Phone, cell phone', // Telephony, mobile phone
  7002: 'Communication, PC/Internet', // Internet
  7003: 'Communication, PC/Software, apps, games', // Software, apps, games
  7004: 'Communication, PC/Postal services', // Postal services
  7005: 'Communication, PC', // Communication, PC
  8000: 'Financial expenses/Taxes', // Taxes
  8001: 'Financial expenses/Insurances', // Insurances
  8002: 'Financial expenses/Loan, interests', // Loans, interests
  8003: 'Financial expenses/Fines', // Fines
  8004: 'Financial expenses/Advisory', // Advisory
  8005: 'Financial expenses/Charges, Fees', // Charges, Fees
  8006: 'Vehicle/Leasing', // Leasing
  8007: 'Financial expenses', // Child Support
  8008: 'Financial expenses', // Financial expenses
  9000: 'Investments/Realty', // Realty
  9001: 'Investments/Vehicles, chattels', // Vehicles, chattels
  9002: 'Investments/Financial investments', // Financial investments
  9003: 'Investments/Savings', // Savings
  9004: 'Investments/Collections', // Collections
  9005: 'Investments', // Investments
  10000: 'Income/Wage, invoices', // Wage, invoices
  10001: 'Income/Interests, dividends', // Interests, dividends
  10002: 'Income/Sale', // Sale
  10003: 'Income/Rental income', // Rental income
  10004: 'Income/Dues, grants', // Dues & grants
  10005: 'Income/Lending, renting', // Lending, renting
  10006: 'Income/Checks, coupons', // Checks, coupons
  10007: 'Income/Lottery, gambling', // Lottery, gambling
  10008: 'Income/Refunds (tax, purchase)', // Refunds (tax, purchase)
  10009: 'Income', // Child Support
  10010: 'Income/Gifts', // Gifts
  10011: 'Income', // Income
  11000: 'Others', // Others
  11001: 'Others/Missing', // Missing
}

// for every envelope missing from `ENVELOPE_PATHS`, so we never drop a record
const FALLBACK_PATH = 'Others'

/**
 * Envelopes of `ENVELOPE_PATHS` mapped to the nearest category we have. Other envelopes map to the same category
 *
 * When the user renamed or recoloured a budgetbakers category of these envelopes, it becomes a subcategory. The shared category keeps its name
 */
const RESEMBLING_ENVELOPES: ReadonlySet<number> = new Set([
  2001, 2002, 2003, 2007, 2009, 2011, 6011, 8007, 10009,
])

/**
 * Document of a budgetbakers export, a CouchDB dump. Deleted documents are still in the file
 */
type Doc = Record<string, unknown>

/**
 * Get the id of a document, without its revision
 */
function docId(doc: Doc): string | null {
  const id = doc._doc_id_rev
  return typeof id === 'string' ? (id.split('::')[0] ?? null) : null
}

function docs(value: unknown): Doc[] {
  return Array.isArray(value) ? (value as Doc[]) : []
}

function removed(doc: Doc): boolean {
  return doc._deleted === true
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/**
 * Get a budgetbakers colour as we store it. Null if it isn't a `#rrggbb` colour
 */
function colorOf(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : null
}

/**
 * Get the colour the user picked for a budgetbakers category. Null if they kept the default one
 */
function customColorOf(category: Doc): string | null {
  return category.customColor === true ? colorOf(category.color) : null
}

function moment(value: unknown): Date | null {
  if (typeof value !== 'string') {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function ids(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((id) => typeof id === 'string')
    : []
}

/**
 * Convert integer cents from budgetbakers to an exact amount
 */
function centsToMoney(cents: unknown, sign: 1 | -1 = 1): Money {
  const units =
    BigInt(Math.round(typeof cents === 'number' ? cents : 0)) * BigInt(sign)
  const negative = units < 0n
  const digits = (negative ? -units : units).toString().padStart(3, '0')
  return `${negative ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`
}

/**
 * Get the sign of a record or a planned payment from its budgetbakers type. 0 is income, 1 is an expense
 */
function signOf(type: unknown): 1 | -1 {
  return type === 0 ? 1 : -1
}

/**
 * Get the currency of an imported account. Falls back to the wallet's currency
 *
 * budgetbakers references a currency document instead of a code, so the fallback is the usual case. Such a reference is longer than a currency, so we never read it as one
 */
function currencyOf(value: unknown, fallback: string): string {
  return (typeof value === 'string' && parseCurrency(value, [])) || fallback
}

/**
 * Rows to store from a budgetbakers file, and the number of records in the file. The count excludes the opening balance records we add
 */
interface BudgetBakersImport {
  contents: Map<ClientSyncTable, Row[]>
  recordCount: number
}

/**
 * @param categoryNames Translated names of the keyed default categories, by key
 */
function buildBudgetBakers(
  json: Record<string, unknown>,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  currency: string,
  categoryNames: Partial<Record<string, string>> = {},
  sourceIds: IdSource = RANDOM_IDS,
): BudgetBakersImport {
  const walletId = wallet.id
  const created = new Date()
  const rows: Partial<Record<SyncTableName, Row[]>> = {}
  const push = (name: SyncTableName, row: Row) => {
    ;(rows[name] ??= []).push(row)
  }

  const categoryOf = (path: string) => defaultCategoryId(wallet.idKey, path)
  const fallbackCategory = categoryOf(FALLBACK_PATH)
  const transfersCategory = categoryOf(KEYED_CATEGORY_PATHS[TRANSFERS]!)
  const adjustmentsCategory = categoryOf(KEYED_CATEGORY_PATHS[ADJUSTMENTS]!)
  const debtsPaidCategory = categoryOf(KEYED_CATEGORY_PATHS[DEBTS_PAID]!)
  const debtsReceivedCategory = categoryOf(
    KEYED_CATEGORY_PATHS[DEBTS_RECEIVED]!,
  )

  // the opening balance is dated at the oldest record of the account
  const openingBalance = new Map<string, { cents: unknown; key: string }>()
  const oldestRecord = new Map<string, Date>()

  const accountIds = new Map<string, string>()
  for (const account of docs(json.Account)) {
    const id = docId(account)
    if (!id || removed(account)) {
      continue
    }
    const copy = sourceIds.id(id)
    accountIds.set(id, copy)
    push('accounts', {
      id: copy,
      walletId,
      name: text(account.name) ?? 'Account',
      color: text(account.color) ?? DEFAULT_ACCOUNT_COLOR,
      currency: currencyOf(account.currency, currency),
      created,
    })
    if (account.initRefAmount) {
      openingBalance.set(copy, { cents: account.initRefAmount, key: id })
    }
  }

  const labelIds = new Map<string, string>()
  for (const label of docs(json.HashTag)) {
    const id = docId(label)
    if (!id || removed(label)) {
      continue
    }
    const copy = sourceIds.id(id)
    labelIds.set(id, copy)
    const name = text(label.name) ?? 'Label'
    push('labels', {
      id: copy,
      walletId,
      name,
      color: text(label.color) ?? labelColor(name),
      created,
    })
  }

  // we map budgetbakers categories to the default categories, and keep what the user changed in them
  const categories = new Map(
    defaultCategoryRows(wallet, categoryNames).map((row) => [row.id, row]),
  )
  type CategoryRow = ReturnType<typeof defaultCategoryRows>[number]
  const subcategory = (
    key: string,
    parent: CategoryRow,
    name: string,
    color: string | null,
  ): CategoryRow => {
    const row = {
      id: sourceIds.id(key),
      walletId,
      categoryId: parent.id,
      name,
      color: color ?? parent.color,
      icon: parent.icon,
      key: null,
    }
    categories.set(row.id, row)
    return row
  }
  const categoryIds = new Map<string, string>()
  // subcategory of a changed category of `RESEMBLING_ENVELOPES`, by envelope
  const resembling = new Map<number, CategoryRow>()
  // subcategories are made once every default holds its final colour, so they copy it
  const resemblingCategories: { id: string; category: Doc }[] = []
  const userCategories: { id: string; category: Doc }[] = []
  for (const category of docs(json.Category)) {
    const id = docId(category)
    if (!id || removed(category)) {
      continue
    }
    const envelope = Number(category.envelopeId)
    const mapped = categories.get(
      categoryOf(ENVELOPE_PATHS[envelope] ?? FALLBACK_PATH),
    )!
    categoryIds.set(id, mapped.id)
    if (category.customCategory === true) {
      userCategories.push({ id, category })
      continue
    }
    const renamed = category.customName === true
    const color = customColorOf(category)
    if (!ENVELOPE_PATHS[envelope] || (!renamed && !color)) {
      continue
    }
    if (RESEMBLING_ENVELOPES.has(envelope)) {
      resemblingCategories.push({ id, category })
    } else {
      mapped.name = (renamed && text(category.name)) || mapped.name
      mapped.color = color ?? mapped.color
    }
  }
  for (const { id, category } of resemblingCategories) {
    const envelope = Number(category.envelopeId)
    const mapped = categories.get(categoryIds.get(id)!)!
    const row = subcategory(
      id,
      mapped,
      text(category.name) ?? mapped.name,
      customColorOf(category),
    )
    resembling.set(envelope, resembling.get(envelope) ?? row)
    categoryIds.set(id, row.id)
  }
  for (const { id, category } of userCategories) {
    const envelope = Number(category.envelopeId)
    const path = ENVELOPE_PATHS[envelope] ?? FALLBACK_PATH
    // the subcategory of the envelope sits one level below its mapped category
    const deepEnough = path.split('/').length + 2 <= MAX_CATEGORY_DEPTH
    const parent =
      (deepEnough && resembling.get(envelope)) ||
      categories.get(categoryOf(path))!
    const row = subcategory(
      id,
      parent,
      text(category.name) ?? 'Category',
      colorOf(category.color),
    )
    categoryIds.set(id, row.id)
  }
  for (const row of categories.values()) {
    push('categories', row)
  }

  const plannedIds = new Map<string, string>()
  // occurrence by budgetbakers record id, so the record gets the id the app derives when validating
  const occurrences = new Map<
    string,
    { plannedId: string; idKey: Uint8Array; date: Date }
  >()
  for (const planned of docs(json.StandingOrder)) {
    const id = docId(planned)
    const items = docs(planned.items)
    // keep a deleted planned payment that still has occurrences with records
    if (!id || (removed(planned) && items.length === 0)) {
      continue
    }
    const accountId = accountIds.get(String(planned.accountId))
    // generateFromDate can be missing. then use the first occurrence, then the creation date
    const startDate =
      moment(planned.generateFromDate) ??
      moment(items[0]?.originalDate) ??
      moment(planned.reservedCreatedAt)
    if (!accountId || !startDate) {
      continue
    }
    const copy = sourceIds.id(id)
    const idKey = sourceIds.idKey(id)
    plannedIds.set(id, copy)
    const timezone = deviceZone()
    const rule = text(planned.recurrenceRule)
    push('planned', {
      id: copy,
      accountId,
      toAccountId: null,
      categoryId:
        categoryIds.get(String(planned.categoryId)) ?? fallbackCategory,
      debtId: null,
      name: text(planned.name) ?? 'Planned payment',
      value: centsToMoney(planned.amount, signOf(planned.type)),
      payee: null,
      description: text(planned.note),
      startDate,
      recurrenceRule: rule && normaliseRule(rule, startDate, timezone),
      timezone,
      autoValidate: false,
      idKey,
      created,
    })
    for (const label of ids(planned.labels)) {
      const labelId = labelIds.get(label)
      if (labelId) {
        push('planned_labels', {
          id: sourceIds.id(`${id}:${label}`),
          plannedId: copy,
          labelId,
        })
      }
    }
    for (const item of items) {
      const date = moment(item.originalDate)
      if (!date) {
        continue
      }
      const claimed = ids(item.recordIds)
      if (claimed.length > 0) {
        for (const record of claimed) {
          occurrences.set(record, { plannedId: copy, idKey, date })
        }
      } else if (item.dismissed === true) {
        // only dismissed occurrences get an entry. a validated occurrence is its record
        push('planned_entries', {
          id: occurrenceId(idKey, date, 'entry'),
          plannedId: copy,
          plannedDate: date,
        })
      }
    }
  }

  const debtIds = new Map<string, string>()
  for (const debt of docs(json.Debt)) {
    const id = docId(debt)
    if (!id || removed(debt)) {
      continue
    }
    const copy = sourceIds.id(id)
    debtIds.set(id, copy)
    // we drop the budgetbakers amount, because a debt's balance is the sum of its records
    push('debts', {
      id: copy,
      walletId,
      payee: text(debt.name) ?? 'Debt',
      description: text(debt.note),
      created,
    })
  }

  // first record of a transfer, by budgetbakers transfer id. leftovers are transfers out of the wallet
  const transferHalves = new Map<string, Row>()
  let recordCount = 0
  for (const record of docs(json.Record)) {
    const id = docId(record)
    if (!id || removed(record)) {
      continue
    }
    const accountId = accountIds.get(String(record.accountId))
    const datetime = moment(record.recordDate)
    if (!accountId || !datetime) {
      continue
    }
    let plannedId: string | null = null
    let debtId: string | null = null
    for (const reference of docs(record.refObjects)) {
      const target = typeof reference.id === 'string' ? reference.id : ''
      plannedId = plannedIds.get(target) ?? plannedId
      debtId = debtIds.get(target) ?? debtId
    }
    const occurrence = occurrences.get(id)
    if (occurrence) {
      plannedId = occurrence.plannedId
    }
    const transfer = record.transfer === true
    const pairedWith = transfer
      ? transferHalves.get(String(record.transferId))
      : undefined
    const sign = signOf(record.type)
    let categoryId =
      categoryIds.get(String(record.categoryId)) ?? fallbackCategory
    if (transfer) {
      categoryId = transfersCategory
    } else if (debtId) {
      // same category as a debt record created in the app
      categoryId = sign < 0 ? debtsPaidCategory : debtsReceivedCategory
    }
    const row: Row = {
      id: occurrence
        ? occurrenceId(occurrence.idKey, occurrence.date, 'records')
        : sourceIds.id(id),
      accountId,
      categoryId,
      debtId,
      transferId: (pairedWith?.id as string | undefined) ?? null,
      plannedId,
      value: centsToMoney(record.refAmount, sign),
      payee: text(record.payee),
      description: text(record.note),
      datetime,
      created,
    }
    push('records', row)
    recordCount += 1
    for (const label of ids(record.labels)) {
      const labelId = labelIds.get(label)
      if (labelId) {
        push('record_labels', {
          id: sourceIds.id(`${id}:${label}`),
          recordId: row.id,
          labelId,
        })
      }
    }
    if (transfer) {
      if (pairedWith) {
        // the first record references this one back
        pairedWith.transferId = row.id
        transferHalves.delete(String(record.transferId))
      } else {
        transferHalves.set(String(record.transferId), row)
      }
    }
    const oldest = oldestRecord.get(accountId)
    if (!oldest || datetime < oldest) {
      oldestRecord.set(accountId, datetime)
    }
  }

  for (const [accountId, { cents, key }] of openingBalance) {
    push('records', {
      id: sourceIds.id(`opening:${key}`),
      accountId,
      categoryId: adjustmentsCategory,
      debtId: null,
      transferId: null,
      plannedId: null,
      value: centsToMoney(cents),
      payee: null,
      description: null,
      datetime: oldestRecord.get(accountId) ?? created,
      created,
    })
  }

  const contents = new Map<ClientSyncTable, Row[]>()
  for (const [name, list] of Object.entries(rows)) {
    contents.set(syncTables[name as SyncTableName], list)
  }
  return { contents, recordCount }
}

export const budgetBakersFormat: ImportFormat = {
  name: 'budgetbakers',
  label: 'budgetbakers',

  detect(source: ImportSource): ImportDetection | null {
    const json = source.json
    if (typeof json !== 'object' || json === null) {
      return null
    }
    const file = json as Record<string, unknown>
    // every budgetbakers export has these two collections
    if (!Array.isArray(file.Account) || !Array.isArray(file.Record)) {
      return null
    }
    // build once with a fake wallet, so the count matches what the import writes
    const counted = buildBudgetBakers(
      file,
      { id: crypto.randomUUID(), idKey: newIdKey() },
      DEFAULT_CURRENCY,
    )
    return {
      formatName: 'budgetbakers',
      formatVersion: null,
      recordCount: counted.recordCount,
      // the file holds every wallet of an account, without naming any
      wallet: { name: null, currency: null, rate: null, decimals: null },
      // an account without a currency got the fake wallet's currency, so that currency can be listed here
      currencies: accountCurrencies(counted.contents),
      // the file changes the default categories, so we write them ourselves
      seedDefaults: false,
      build: (wallet, currency, categoryNames, ids) =>
        buildBudgetBakers(file, wallet, currency, categoryNames, ids).contents,
    }
  },
}
