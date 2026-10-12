import { CURRENCIES, DEFAULT_ACCOUNT_COLOR } from '../accounts'
import {
  ADJUSTMENTS,
  defaultCategoryId,
  KEYED_CATEGORY_PATHS,
  TRANSFERS,
} from '../categories'
import { DEFAULT_LABEL_COLOR } from '../labels'
import type { Money } from '../money'
import { occurrenceId } from '../recurrence'
import {
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import type { ImportDetection, ImportFormat, ImportSource } from './types'

/**
 * Path of the default category for each budgetbakers category name
 *
 * Names from one real English export. Business categories are missing, because we only ship the personal template
 */
const CATEGORY_PATHS: Record<string, string> = {
  '': 'Others',
  Achats: 'Shopping',
  Alimentation: 'Food, drinks/Groceries',
  'Allocations familiales': 'Income/Dues, grants',
  Amendes: 'Financial expenses/Fines',
  'Animaux de compagnie': 'Shopping/Pets, animals',
  'Assurance des véhicules': 'Vehicle/Vehicle insurance',
  'Automatic bank statements reading': 'Others',
  Autres: 'Others',
  'Bar, café': 'Food, drinks/Bar, cafe',
  'Bien-être, beauté': 'Life, entertainement/Wellness, beauty',
  'Bijoux, accessoires': 'Shopping',
  'Cadeaux in': 'Income/Gifts',
  'Cadeaux out': 'Life, entertainement/Charity, gifts',
  Carburant: 'Vehicle/Fuel, electricity',
  'Charges, Fees': 'Financial expenses/Charges, Fees',
  'Cotisations & subventions': 'Income/Dues, grants',
  'Crédit-bail': 'Vehicle/Leasing',
  'Culture, sport events': 'Life, entertainement/Culture, sport events',
  Dette: 'Financial expenses/Loan, interests',
  Dons: 'Income/Gifts',
  'Drug-store, chemist': 'Life, entertainement/Health care, doctor',
  'Education, development': 'Life, entertainement/Education, development',
  Electricity: 'Housing/Energy, utilities',
  'Entretien du véhicule': 'Vehicle/Vehicle maintenance',
  'Frais financiers': 'Financial expenses',
  'Health and beauty': 'Life, entertainement/Wellness, beauty',
  'Hobbies, passions': 'Life, entertainement/Hobbies',
  'Inconnu(e)': 'Others',
  Insurances: 'Financial expenses/Insurances',
  Internet: 'Communication, PC/Internet',
  'Intérêts, dividendes': 'Income/Interests, dividends',
  Investissements: 'Investments',
  'Jeux vidéos': 'Communication, PC/Software, apps, games',
  'Liste de courses': 'Food, drinks/Groceries',
  'Livres, audio, abonnements':
    'Life, entertainement/Books, audio, subscriptions',
  Logement: 'Housing',
  'Logiciels, applications, jeux': 'Communication, PC/Software, apps, games',
  Loisirs: 'Life, entertainement',
  'Longue distance': 'Transportation/Long distance',
  'Maison, Jardin': 'Shopping/Home, garden',
  'Multimédia, PC': 'Communication, PC',
  'Nourritures & Boissons': 'Food, drinks',
  OneClick: 'Others',
  Outils: 'Shopping/Stationery, tools',
  Papeterie: 'Shopping/Stationery, tools',
  Parking: 'Vehicle/Parking',
  Pièces: 'Vehicle/Vehicle maintenance',
  'Prêt, intérêts': 'Financial expenses/Loan, interests',
  'Prêt, location': 'Income/Lending, renting',
  'Remboursements (impôt, achat)': 'Income/Refunds (tax, purchase)',
  Rentals: 'Vehicle/Rentals',
  'Restaurant, fast food': 'Food, drinks/Restaurant, fast-food',
  Revenu: 'Income',
  'Salaires, factures': 'Income/Wage, invoices',
  Services: 'Housing/Services',
  'Soins de santé, médecin': 'Life, entertainement/Health care, doctor',
  'Sport, remise en forme': 'Life, entertainement/Active sport, fitness',
  Taxes: 'Financial expenses/Taxes',
  'Taxes - VAT, income, other': 'Financial expenses/Taxes',
  Transférer: 'Others',
  Transports: 'Transportation',
  'Transports en commun': 'Transportation/Public transport',
  'Téléphone, téléphone portable': 'Communication, PC/Phone, cell phone',
  'Unknown Expense': 'Others',
  'Unknown Income': 'Others',
  'Vacances, voyages, hôtels': 'Life, entertainement/Holiday, trips, hotels',
  Vente: 'Income/Sale',
  Véhicule: 'Vehicle',
  'Véhicules, biens personnels': 'Investments/Vehicles, chattels',
  'Vêtements & Chaussures': 'Shopping/Clothes, shoes',
  Économies: 'Investments/Savings',
  'Électroniques, accessoires': 'Shopping/Electronics, accessories',
  'Énergie, services publics': 'Housing/Energy, utilities',
  'Événements de la vie': 'Life, entertainement/Life events',
}

// for every category name missing from `CATEGORY_PATHS`, so we never drop a record
const FALLBACK_PATH = 'Others'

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
  const whole = BigInt(Math.round(typeof cents === 'number' ? cents : 0))
  const units = whole * 100n * BigInt(sign)
  const negative = units < 0n
  const digits = (negative ? -units : units).toString().padStart(5, '0')
  return `${negative ? '-' : ''}${digits.slice(0, -4)}.${digits.slice(-4)}`
}

/**
 * Get the currency of an imported account. Falls back to the wallet's currency
 *
 * budgetbakers references a currency document instead of a code, so the fallback is the usual case
 */
function currencyOf(value: unknown, fallback: string): string {
  const code = typeof value === 'string' ? value.toUpperCase() : ''
  return (CURRENCIES as readonly string[]).includes(code) ? code : fallback
}

/**
 * Rows to store from a budgetbakers file, and the number of records in the file. The count excludes the opening balance records we add
 */
interface BudgetBakersImport {
  contents: Map<ClientSyncTable, Row[]>
  recordCount: number
}

function buildBudgetBakers(
  json: Record<string, unknown>,
  walletId: string,
  currency: string,
): BudgetBakersImport {
  const created = new Date()
  const rows: Partial<Record<SyncTableName, Row[]>> = {}
  const push = (name: SyncTableName, row: Row) => {
    ;(rows[name] ??= []).push(row)
  }

  const categoryOf = (path: string) => defaultCategoryId(walletId, path)
  const fallbackCategory = categoryOf(FALLBACK_PATH)
  const transfersCategory = categoryOf(KEYED_CATEGORY_PATHS[TRANSFERS]!)
  const adjustmentsCategory = categoryOf(KEYED_CATEGORY_PATHS[ADJUSTMENTS]!)

  // the opening balance is dated at the oldest record of the account
  const openingBalance = new Map<string, unknown>()
  const oldestRecord = new Map<string, Date>()

  const accountIds = new Map<string, string>()
  for (const account of docs(json.Account)) {
    const id = docId(account)
    if (!id || removed(account)) {
      continue
    }
    const copy = crypto.randomUUID()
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
      openingBalance.set(copy, account.initRefAmount)
    }
  }

  const labelIds = new Map<string, string>()
  for (const label of docs(json.HashTag)) {
    const id = docId(label)
    if (!id || removed(label)) {
      continue
    }
    const copy = crypto.randomUUID()
    labelIds.set(id, copy)
    push('labels', {
      id: copy,
      walletId,
      name: text(label.name) ?? 'Label',
      color: text(label.color) ?? DEFAULT_LABEL_COLOR,
    })
  }

  // we map budgetbakers categories to the default categories instead of storing them
  const categoryIds = new Map<string, string>()
  for (const category of docs(json.Category)) {
    const id = docId(category)
    if (!id || removed(category)) {
      continue
    }
    const name = typeof category.name === 'string' ? category.name : ''
    categoryIds.set(id, categoryOf(CATEGORY_PATHS[name] ?? FALLBACK_PATH))
  }

  const plannedIds = new Map<string, string>()
  // occurrence by budgetbakers record id, so the record gets the id the app derives when validating
  const occurrences = new Map<string, { plannedId: string; date: Date }>()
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
    const copy = crypto.randomUUID()
    plannedIds.set(id, copy)
    push('planned', {
      id: copy,
      accountId,
      toAccountId: null,
      categoryId:
        categoryIds.get(String(planned.categoryId)) ?? fallbackCategory,
      debtId: null,
      name: text(planned.name) ?? 'Planned payment',
      value: centsToMoney(planned.amount),
      payee: null,
      description: text(planned.note),
      startDate,
      recurrenceRule: text(planned.recurrenceRule),
      timezone: null,
      autoValidate: false,
      created,
    })
    for (const label of ids(planned.labels)) {
      const labelId = labelIds.get(label)
      if (labelId) {
        push('planned_labels', {
          id: crypto.randomUUID(),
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
          occurrences.set(record, { plannedId: copy, date })
        }
      } else if (item.dismissed === true) {
        // only dismissed occurrences get an entry. a validated occurrence is its record
        push('planned_entries', {
          id: occurrenceId(copy, date, 'entry'),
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
    const copy = crypto.randomUUID()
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
    const row: Row = {
      id: occurrence
        ? occurrenceId(occurrence.plannedId, occurrence.date, 'records')
        : crypto.randomUUID(),
      accountId,
      categoryId: transfer
        ? transfersCategory
        : (categoryIds.get(String(record.categoryId)) ?? fallbackCategory),
      debtId,
      transferId: (pairedWith?.id as string | undefined) ?? null,
      plannedId,
      value: centsToMoney(record.refAmount, record.type === 0 ? 1 : -1),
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
          id: crypto.randomUUID(),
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

  for (const [accountId, cents] of openingBalance) {
    push('records', {
      id: crypto.randomUUID(),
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
    // build once with a fake wallet id, so the count matches what the import writes
    const counted = buildBudgetBakers(file, crypto.randomUUID(), CURRENCIES[0])
    return {
      formatName: 'budgetbakers',
      formatVersion: null,
      recordCount: counted.recordCount,
      // the file holds every wallet of an account, without naming any
      wallet: { name: null, currency: null },
      seedDefaults: true,
      build: (walletId, currency) =>
        buildBudgetBakers(file, walletId, currency).contents,
    }
  },
}
