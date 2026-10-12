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
 * The default category a budgetbakers category of each name is read as, by that name
 *
 * budgetbakers names its categories in the language the account was created in, so these are the names of one real export rather than a translation of the whole set. A name missing from here is read as `Others`, which keeps the record and its amount: the user can move it, and no import ever drops money because we do not recognise a category. The business categories are all missing, since the app only ships the personal template (the TODO in categories.ts)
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

// a category name this does not hold, which every business category is, keeps the record and files it here rather than losing it
const FALLBACK_PATH = 'Others'

/**
 * One document of a budgetbakers export, which is a CouchDB dump: every document names itself through `_doc_id_rev` and a deleted one is still in the file
 */
type Doc = Record<string, unknown>

/**
 * The identifier the rest of the file points at this document by, which is its document id without the revision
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
 * An amount as the database holds it, from the whole number of cents budgetbakers holds
 *
 * Never a float: the cents are scaled to the hundredths of a cent the column holds as an integer, so a balance of a hundred thousand is as exact as one of ten
 */
function centsToMoney(cents: unknown, sign: 1 | -1 = 1): Money {
  const whole = BigInt(Math.round(typeof cents === 'number' ? cents : 0))
  const units = whole * 100n * BigInt(sign)
  const negative = units < 0n
  const digits = (negative ? -units : units).toString().padStart(5, '0')
  return `${negative ? '-' : ''}${digits.slice(0, -4)}.${digits.slice(-4)}`
}

/**
 * The currency of an imported account, which is the wallet's unless the file names one this app knows
 *
 * budgetbakers points an account at a currency document of its own rather than naming a code, so this is almost always the wallet's
 */
function currencyOf(value: unknown, fallback: string): string {
  const code = typeof value === 'string' ? value.toUpperCase() : ''
  return (CURRENCIES as readonly string[]).includes(code) ? code : fallback
}

/**
 * What a budgetbakers file turns into: the rows to store, and how many of the file's own records they hold
 *
 * The count leaves out the opening balances this books as records of their own, since it is what the modal shows the user of their file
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

  // the opening balance is dated the account's oldest record, since a balance the account started on has to come before everything it holds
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

  // budgetbakers categories are not stored: a record is filed under the default category its budgetbakers one maps to, which is why an import of this format asks for the defaults to be seeded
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
  // the record of a validated occurrence, by the budgetbakers record the occurrence claims, so its identifier can be derived from the planned payment the way the app derives it when the user validates one
  const occurrences = new Map<string, { plannedId: string; date: Date }>()
  for (const planned of docs(json.StandingOrder)) {
    const id = docId(planned)
    const items = docs(planned.items)
    // some are marked as deleted though they still hold occurrences the wallet has records for, which the user would not expect to lose
    if (!id || (removed(planned) && items.length === 0)) {
      continue
    }
    const accountId = accountIds.get(String(planned.accountId))
    // generateFromDate can be missing, in which case the first occurrence says when the schedule starts, and the day budgetbakers created it is the last resort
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
        // an occurrence the user dismissed is the one thing an entry row means, so an occurrence that was validated instead is carried by the record it created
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
    // the amount budgetbakers holds is dropped: a debt here is worth what its records come to, so storing the remainder beside them would be a second answer to the same question
    push('debts', {
      id: copy,
      walletId,
      payee: text(debt.name) ?? 'Debt',
      description: text(debt.note),
      created,
    })
  }

  // the first half of a transfer, by the identifier budgetbakers pairs the two halves under. whatever is left when every record is read is a transfer with the other side outside the wallet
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
        // the half stored first names this one back, so each half of a pair names the other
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
    // the two collections every export of this format holds, which no other format we read names
    if (!Array.isArray(file.Account) || !Array.isArray(file.Record)) {
      return null
    }
    // built once against a wallet that will never exist, so the count the modal shows is the rows an import really writes rather than a second reading of the same rules
    const counted = buildBudgetBakers(file, crypto.randomUUID(), CURRENCIES[0])
    return {
      formatName: 'budgetbakers',
      formatVersion: null,
      recordCount: counted.recordCount,
      // the file is a dump of every wallet of an account at once and names none of them
      wallet: { name: null, currency: null },
      seedDefaults: true,
      build: (walletId, currency) =>
        buildBudgetBakers(file, walletId, currency).contents,
    }
  },
}
