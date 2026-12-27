import { and, between, eq, inArray, isNull, not } from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import * as schema from '~/db/schema'
import type { ClientSyncTable, Row } from '~/sync/registry'
import type { LocalDb, LocalTx } from '~/sync/store'
import { nameColor, queryChunks } from '~/utils'
import {
  categoryDepth,
  defaultCategoryId,
  defaultCategoryRows,
  findKeyedCategory,
  MAX_CATEGORY_DEPTH,
  MISSING_PATH,
  NEW_CATEGORY_COLOR,
  NEW_CATEGORY_ICON,
  TRANSFERS,
} from '../categories'
import { parseCurrency, standardDecimals } from '../currencies'
import {
  addMoney,
  isZeroMoney,
  moneyDecimals,
  moneySign,
  moneyToNumber,
  negateMoney,
  type Money,
} from '../money'
import { plannedZone } from '../planned'
import { convertMoney, toRate } from '../rates'
import { insertRecords } from '../records'
import {
  occurrenceId,
  occurrencesBetween,
  parseRecurrence,
} from '../recurrence'
import { buildConflictUpdateColumns } from '../shared'
import { derivedId, newIdKey } from '../uuid'
import {
  createCategoriser,
  createPayeeNamer,
  payeeKey,
  type Categoriser,
} from './categorise'
import { becomesPlanned, plannedFromRecords } from './future'
import {
  detectSeries,
  nearAmount,
  paymentWindow,
  type DetectedSeries,
} from './recurring'
import type { SourceRow } from './sheet'
import { fold } from './sheet/values'

/**
 * What to do with an account, category or label of the file: the id of the wallet's own to use instead, `create` or `ignore`. Accounts can't be ignored, and an ignored category leaves the row to the categoriser
 */
export type Decision = string

/**
 * Decisions by the id of the file's account, category or label. For a spreadsheet, that id is the name it has in the file
 */
export interface Decisions {
  accounts: Map<string, Decision>
  categories: Map<string, Decision>
  labels: Map<string, Decision>
}

/**
 * An account, category or label of the file. Rows of a wallet export carry every column of their table
 */
export interface SourceEntity {
  id: string
  name: string
  /**
   * Currency of an account. Null when the file has none
   */
  currency?: string | null
  /**
   * Decimals of an account in a wallet export
   */
  decimals?: number
  color?: string
  icon?: string
  /**
   * Id of a category's parent in the file
   */
  categoryId?: string | null
  /**
   * Key of a default category, as `findKeyedCategory` reads it
   */
  key?: string | null
  created?: Date
}

export interface Sources {
  accounts: SourceEntity[]
  categories: SourceEntity[]
  labels: SourceEntity[]
}

/**
 * The wallet an import writes into
 */
export type ImportWallet = Pick<
  schema.Wallet,
  'id' | 'idKey' | 'currency' | 'rate' | 'decimals'
>

/**
 * One record of the file, with its account, category and labels still the file's
 */
export interface DraftRecord {
  /**
   * Id of a record in a wallet export. Null for a spreadsheet row, since `importedId` derives its id
   */
  id: string | null
  account: string
  /**
   * Null to let the categoriser pick the category
   */
  category: string | null
  labels: string[]
  datetime: Date | null
  value: Money | null
  payee: string | null
  description: string | null
  currency: string | null
  /**
   * Text of the spreadsheet row before cleanup. `importedId` derives the id from it
   */
  text: string
  transferId: string | null
  debtId: string | null
  /**
   * Record this one is a debt share of. Only our own export carries it
   */
  shareOf?: string | null
  plannedId: string | null
  /**
   * True for a transfer half we add because the file holds only the other half. Its value is the opposite of the first record's, converted to its account's currency. Its id is derived from the first record's id
   */
  counterpart: boolean
  /**
   * True if the bank has yet to book the payment
   */
  pending: boolean
}

/**
 * One row of the rows step: a record, or the two records of a transfer
 */
export type DraftRow = DraftRecord[]

/**
 * Whether a row is in the wallet already
 *
 * - `new`: not in the wallet
 * - `imported`: imported before, or entered by hand with the same date, amount and text
 * - `deleted`: imported before, then deleted. Importing it again restores it
 * - `duplicate`: maybe entered by hand, with the same amount a few days apart
 * - `unreadable`: without a date or an amount
 */
export type RowStatus =
  'new' | 'imported' | 'deleted' | 'duplicate' | 'unreadable'

/**
 * A record as it will be written, with the wallet's ids
 */
export interface ResolvedRecord {
  id: string
  accountId: string
  categoryId: string | null
  labelIds: string[]
  datetime: Date
  value: Money
  payee: string | null
  description: string | null
  transferId: string | null
  debtId: string | null
  shareOf?: string | null
  plannedId: string | null
}

/**
 * Category the user gave a row in the rows step
 */
export interface PickedCategory {
  categoryId: string | null
  /**
   * False when the category came from another row of the same payee. A later pick on that payee can change it again
   */
  byHand: boolean
}

export interface ReviewedRow {
  /**
   * Position of the row in the review
   */
  key: number
  status: RowStatus
  /**
   * True for a new row. Only new rows are selected by default
   */
  checked: boolean
  /**
   * Category of every record of the row. Null if none was found, so the user has to pick one
   */
  categoryId: string | null
  /**
   * True if the file gives a currency other than the account's. We only show a warning
   */
  currencyMismatch: boolean
  /**
   * Records to write. Empty for an unreadable row
   */
  records: ResolvedRecord[]
  /**
   * Stored record a `duplicate` row may repeat
   */
  duplicateOf: schema.Record | null
  /**
   * Planned payment whose occurrence the row's record validates, see `markStored`
   */
  validates: schema.Planned | null
  /**
   * Amount the row replaces, when it differs from the row's amount. That is the amount of the record paying the one-time planned payment the row validates, else of the planned payment itself. Null otherwise
   */
  changedFrom: Money | null
  /**
   * True if the bank has yet to book the payment. The row is written as a one-time planned payment that waits for validation
   */
  pending: boolean
  /**
   * True to write the records as a one-time planned payment, see `becomesPlanned`. It takes the id of the first record, and records itself on its date unless `pending`
   */
  planned: boolean
  /**
   * Key of the recurring payment this row belongs to, see `DetectedSeries`
   */
  series: string | null
  /**
   * Fields shown on the row in the rows step
   */
  shown: Pick<DraftRecord, 'datetime' | 'value' | 'payee' | 'description'> & {
    accountId: string
    labelIds: string[]
  }
}

/**
 * Accounts, categories and labels the import creates, by their new id
 */
export interface Created {
  accounts: Map<string, typeof schema.accounts.$inferInsert>
  categories: Map<string, typeof schema.categories.$inferInsert>
  labels: Map<string, typeof schema.labels.$inferInsert>
}

/**
 * Everything `writeImport` needs
 */
export interface Review {
  wallet: ImportWallet
  rows: ReviewedRow[]
  created: Created
  /**
   * Ids of the created accounts, categories and labels we write whatever rows the user picks, such as the accounts of a wallet export
   */
  required: Set<string>
  /**
   * Rows of other tables we write with the records whatever rows the user picks, such as the planned payments of a wallet export. Parents come first
   */
  extras: Map<ClientSyncTable, Row[]>
  /**
   * Recurring payments among the rows, written as planned payments. The user can leave each one out
   */
  series: DetectedSeries[]
}

// a record entered by hand matches a row this many days away
export const DUPLICATE_WINDOW = Duration.fromObject({ days: 3 }).toMillis()

// a row of the same payee pays a one-time planned payment this many days away, whatever its amount. A bank can book a card payment days after reserving it
const ONE_TIME_WINDOW = Duration.fromObject({ days: 10 }).toMillis()

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function sameName(a: string, b: string): boolean {
  return fold(a.trim()) === fold(b.trim())
}

/**
 * Get the id of a spreadsheet row's category among `sheetSources`: its name, or the names of the category and its subcategory
 */
// as JSON, so a category named "A/B" stays apart from the subcategory B of A
function sheetCategory(row: SourceRow): string | null {
  return row.category && row.subcategory
    ? JSON.stringify([row.category, row.subcategory])
    : row.category
}

/**
 * List the accounts, categories and labels the rows of a spreadsheet name, each by its name. A subcategory is listed under the name of its category and its own, with its category as parent
 *
 * Rows without an account are listed under the empty name, and go into whichever account the user picks for it
 */
export function sheetSources(rows: SourceRow[]): Sources {
  const accounts = new Map<string, SourceEntity>()
  const categories = new Map<string, SourceEntity>()
  const labels = new Map<string, SourceEntity>()
  for (const row of rows) {
    const name = row.account ?? ''
    const account = accounts.get(name) ?? { id: name, name, currency: null }
    account.currency ??= row.currency
    accounts.set(name, account)
    if (row.toAccount && !accounts.has(row.toAccount)) {
      accounts.set(row.toAccount, {
        id: row.toAccount,
        name: row.toAccount,
        currency: null,
      })
    }
    if (row.category) {
      categories.set(row.category, { id: row.category, name: row.category })
    }
    const id = sheetCategory(row)
    if (id && row.subcategory) {
      categories.set(id, {
        id,
        name: row.subcategory,
        categoryId: row.category,
      })
    }
    for (const label of row.labels) {
      labels.set(label, { id: label, name: label })
    }
  }
  return {
    accounts: [...accounts.values()],
    categories: [...categories.values()],
    labels: [...labels.values()],
  }
}

/**
 * Get the wallet's accounts, categories and labels, without deleted ones
 */
export async function walletEntities(tx: LocalDb | LocalTx, walletId: string) {
  const live = <
    T extends
      typeof schema.accounts | typeof schema.categories | typeof schema.labels,
  >(
    table: T,
  ) => and(eq(table.walletId, walletId), not(table.deleted))
  const [accounts, categories, labels] = await Promise.all([
    tx.select().from(schema.accounts).where(live(schema.accounts)),
    tx.select().from(schema.categories).where(live(schema.categories)),
    tx.select().from(schema.labels).where(live(schema.labels)),
  ])
  return { accounts, categories, labels }
}

export type WalletEntities = Awaited<ReturnType<typeof walletEntities>>

/**
 * Suggest a decision for each account, category and label of the file: the wallet's own of the same name, whatever the case, or `create`
 *
 * Rows without an account go into the wallet's first account by name
 *
 * @param decided Decisions already taken, kept as they are
 */
export async function suggestDecisions(
  tx: LocalDb | LocalTx,
  walletId: string,
  sources: Sources,
  decided?: Decisions,
): Promise<Decisions> {
  const wallet = await walletEntities(tx, walletId)
  const suggest = (
    kind: keyof Sources,
    fallback?: (source: SourceEntity) => string | undefined,
  ) =>
    new Map(
      sources[kind].map((source) => {
        const match =
          decided?.[kind].get(source.id) ??
          wallet[kind].find((own) => sameName(own.name, source.name))?.id ??
          fallback?.(source)
        return [source.id, match ?? 'create']
      }),
    )
  const firstAccount = wallet.accounts.toSorted((a, b) =>
    a.name.localeCompare(b.name),
  )[0]
  return {
    accounts: suggest('accounts', (source) =>
      source.name === '' ? firstAccount?.id : undefined,
    ),
    categories: suggest('categories'),
    labels: suggest('labels'),
  }
}

/**
 * Get the currency of an account to create: the one the file gives it, else the wallet's main currency
 */
function createdCurrency(
  given: string | null | undefined,
  wallet: ImportWallet,
  accounts: schema.Account[],
): string {
  return (
    (given &&
      parseCurrency(given, [
        wallet.currency,
        ...accounts.map((account) => account.currency),
      ])) ||
    wallet.currency
  )
}

/**
 * Get the currencies of the accounts the decisions create that the wallet has no rate for yet, sorted
 */
export function unratedCurrencies(
  sources: Sources,
  decisions: Decisions,
  wallet: ImportWallet,
  accounts: schema.Account[],
): string[] {
  const rated = new Set([
    wallet.currency,
    ...accounts.map((account) => account.currency),
  ])
  return [
    ...new Set(
      sources.accounts
        .filter(
          (source) =>
            (decisions.accounts.get(source.id) ?? 'create') === 'create',
        )
        .map((source) => createdCurrency(source.currency, wallet, accounts))
        .filter((currency) => !rated.has(currency)),
    ),
  ].sort()
}

/**
 * Get the id of each record of a spreadsheet row, so importing the same row again finds it
 *
 * The id derives from the date and time the file writes, so it is the same in every timezone. A pending payment's id differs from the id of the booked payment the bank writes for it later. A record already holding the id derived from the UTC time keeps it
 */
async function importedIds(
  tx: LocalDb | LocalTx,
  idKey: Uint8Array,
  drafts: DraftRow[],
  accountOf: (account: string) => string,
): Promise<Map<DraftRecord, string>> {
  // identical rows of one file get different ids
  const seen = new Map<string, number>()
  const derived = drafts.filter(readable).flatMap((draft) =>
    draft.flatMap((record) => {
      if (record.id || record.counterpart) {
        return []
      }
      const accountId = accountOf(record.account)
      const at = record.datetime!
      const same = JSON.stringify([accountId, at, record.value, record.text])
      const n = seen.get(same) ?? 0
      seen.set(same, n + 1)
      const id = (kind: string, time: string | null) =>
        derivedId(
          idKey,
          JSON.stringify([kind, accountId, time, record.value, record.text, n]),
        )
      return [
        {
          record,
          id: id(
            record.pending ? 'pending' : 'import',
            DateTime.fromJSDate(at).toISO({ includeOffset: false }),
          ),
          legacy: record.pending ? null : id('import', at.toISOString()),
        },
      ]
    }),
  )
  const held = new Set<string>()
  for (const chunk of queryChunks(derived.flatMap((one) => one.legacy ?? []))) {
    for (const table of [schema.records, schema.planned]) {
      const rows = await tx
        .select({ id: table.id })
        .from(table)
        .where(inArray(table.id, chunk))
      rows.forEach((row) => held.add(row.id))
    }
  }
  return new Map(
    derived.map(({ record, id, legacy }) => [
      record,
      legacy && held.has(legacy) ? legacy : id,
    ]),
  )
}

function readable(draft: DraftRow): boolean {
  return draft.every((record) => record.datetime && record.value !== null)
}

/**
 * Turn decisions into the wallet's ids, picking the id of everything created
 *
 * A wallet export keeps the ids of what it creates, so merging it twice creates it once, unless a row of the wallet already holds that id
 */
async function resolve(
  tx: LocalDb | LocalTx,
  wallet: ImportWallet,
  own: WalletEntities,
  sources: Sources,
  decisions: Decisions,
  drafts: DraftRow[],
  rates: Map<string, string>,
) {
  const sourceIds = Object.values(sources)
    .flat()
    .map((source) => source.id)
    .filter((id) => UUID.test(id))
  const held = new Set<string>()
  for (const chunk of queryChunks(sourceIds)) {
    for (const table of [schema.accounts, schema.categories, schema.labels]) {
      const rows = await tx
        .select({ id: table.id })
        .from(table)
        .where(inArray(table.id, chunk))
      rows.forEach((row) => held.add(row.id))
    }
  }
  const newId = (source: SourceEntity) =>
    UUID.test(source.id) && !held.has(source.id)
      ? source.id
      : crypto.randomUUID()

  const created: Created = {
    accounts: new Map(),
    categories: new Map(),
    labels: new Map(),
  }
  const targets = {
    accounts: new Map<string, string>(),
    categories: new Map<string, string>(),
    labels: new Map<string, string>(),
  }
  const now = new Date()

  for (const source of sources.accounts) {
    const decision = decisions.accounts.get(source.id) ?? 'create'
    if (decision !== 'create') {
      targets.accounts.set(source.id, decision)
      continue
    }
    const id = newId(source)
    const values = drafts.flat().filter((draft) => draft.account === source.id)
    const currency = createdCurrency(
      source.currency ?? values.find((draft) => draft.currency)?.currency,
      wallet,
      own.accounts,
    )
    const given = rates.get(currency)
    const shared =
      currency === wallet.currency
        ? wallet
        : own.accounts.find((account) => account.currency === currency)
    targets.accounts.set(source.id, id)
    created.accounts.set(id, {
      id,
      walletId: wallet.id,
      name: source.name,
      color: source.color ?? nameColor(source.name),
      currency,
      // the user gives the rate of a new currency in units of the main currency. Without a rate, one unit is worth one unit of the main currency
      rate:
        shared?.rate ??
        (given ? toRate(Number(given) * Number(wallet.rate)) : wallet.rate),
      // a currency new to the wallet shows every decimal its rows have
      decimals:
        shared?.decimals ??
        source.decimals ??
        Math.max(
          standardDecimals(currency),
          ...values.map((draft) =>
            draft.value ? moneyDecimals(draft.value) : 0,
          ),
        ),
      created: source.created ?? now,
    })
  }

  for (const source of sources.labels) {
    const decision = decisions.labels.get(source.id) ?? 'create'
    if (decision === 'ignore') {
      continue
    }
    if (decision !== 'create') {
      targets.labels.set(source.id, decision)
      continue
    }
    const id = newId(source)
    targets.labels.set(source.id, id)
    created.labels.set(id, {
      id,
      walletId: wallet.id,
      name: source.name,
      color: source.color ?? nameColor(source.name),
      created: source.created ?? now,
    })
  }

  const categorySources = new Map(
    sources.categories.map((source) => [source.id, source]),
  )
  for (const source of sources.categories) {
    const decision = decisions.categories.get(source.id) ?? 'create'
    if (decision === 'ignore') {
      continue
    }
    targets.categories.set(
      source.id,
      decision === 'create' ? newId(source) : decision,
    )
  }
  // a created category goes under what its parent became, moved up while it would sit too deep
  const ownById = new Map(
    own.categories.map((category) => [category.id, category]),
  )
  const depths = new Map<string, number>()
  const depthOf = (id: string): number =>
    depths.get(id) ?? (ownById.has(id) ? categoryDepth(ownById, id) : 0)
  const parentOf = (id: string): string | null =>
    (created.categories.get(id)?.categoryId ?? ownById.get(id)?.categoryId) ||
    null
  const visiting = new Set<string>()
  const createCategory = (source: SourceEntity) => {
    const id = targets.categories.get(source.id)!
    // a file can hold a cycle of categories, which we cut where it loops
    if (created.categories.has(id) || visiting.has(id)) {
      return
    }
    visiting.add(id)
    const parentSource = source.categoryId
      ? categorySources.get(source.categoryId)
      : undefined
    if (
      parentSource &&
      (decisions.categories.get(parentSource.id) ?? 'create') === 'create'
    ) {
      createCategory(parentSource)
    }
    let parent = parentSource
      ? (targets.categories.get(parentSource.id) ?? null)
      : null
    if (parent && visiting.has(parent)) {
      parent = null
    }
    while (parent && depthOf(parent) + 1 > MAX_CATEGORY_DEPTH) {
      parent = parentOf(parent)
    }
    depths.set(id, (parent ? depthOf(parent) : 0) + 1)
    created.categories.set(id, {
      id,
      walletId: wallet.id,
      categoryId: parent,
      name: source.name,
      color: source.color ?? NEW_CATEGORY_COLOR,
      icon: source.icon ?? NEW_CATEGORY_ICON,
      key: null,
    })
    visiting.delete(id)
  }
  for (const source of sources.categories) {
    if ((decisions.categories.get(source.id) ?? 'create') === 'create') {
      createCategory(source)
    }
  }
  // the categoriser files rows under Missing. A wallet may have deleted it before Missing became required, so we create it again, at the root if its parent is gone too
  const missing = defaultCategoryRows(wallet).find(
    (row) => row.id === defaultCategoryId(wallet.idKey, MISSING_PATH),
  )!
  if (!ownById.has(missing.id!)) {
    created.categories.set(missing.id!, {
      ...missing,
      categoryId: ownById.has(missing.categoryId!) ? missing.categoryId : null,
    })
  }
  return { created, targets }
}

/**
 * Get the wallet's id for an account, category or label of the file. Null for an ignored label or category
 */
export type Target = (kind: keyof Sources, id: string) => string | null

/**
 * Review the rows of a file before importing them: map them to the wallet's ids, pick their category, and find the ones the wallet already holds
 */
export async function reviewDrafts(
  tx: LocalDb | LocalTx,
  options: {
    wallet: ImportWallet
    sources: Sources
    drafts: DraftRow[]
    decisions: Decisions
    autoCategorise: boolean
    /**
     * True to give the rows the spelling the wallet uses for their payee, see `createPayeeNamer`
     */
    walletPayees?: boolean
    /**
     * Rate of each currency new to the wallet, in units of the main currency, see `unratedCurrencies`
     */
    rates?: Map<string, string>
    /**
     * True to create every account, category and label the decisions create, even one no picked row uses
     */
    keepCreated?: boolean
    /**
     * Build the rows of other tables we write with the records, such as the planned payments of a wallet export
     */
    extras?: (
      target: Target,
      categorise: Categoriser,
    ) => Map<ClientSyncTable, Row[]>
  },
): Promise<Review> {
  const { wallet, drafts } = options
  const own = await walletEntities(tx, wallet.id)
  const { created, targets } = await resolve(
    tx,
    wallet,
    own,
    options.sources,
    options.decisions,
    drafts,
    options.rates ?? new Map(),
  )
  const ownIds = new Set(
    Object.values(own)
      .flat()
      .map((row) => row.id),
  )
  // a wallet export can point at the wallet's own rows, such as its default categories
  const target: Target = (kind, id) =>
    targets[kind].get(id) ?? (ownIds.has(id) ? id : null)
  const categorise = await createCategoriser(tx, wallet, options.autoCategorise)
  const accountCurrency = new Map([
    ...own.accounts.map((account) => [account.id, account.currency] as const),
    ...[...created.accounts.values()].map(
      (account) => [account.id!, account.currency] as const,
    ),
  ])
  const accountRate = new Map([
    ...own.accounts.map((account) => [account.id, account.rate] as const),
    ...[...created.accounts.values()].map(
      (account) => [account.id!, account.rate ?? wallet.rate] as const,
    ),
  ])
  const now = new Date()
  const labelsOf = (draft: DraftRecord) =>
    draft.labels.flatMap((label) => target('labels', label) ?? [])

  const ids = await importedIds(tx, wallet.idKey, drafts, (account) =>
    target('accounts', account)!,
  )
  const rows: ReviewedRow[] = drafts.map((draft, key) => {
    const [first] = draft as [DraftRecord]
    const accountId = target('accounts', first.account)!
    const shown = { ...first, accountId, labelIds: labelsOf(first) }
    if (!readable(draft)) {
      return {
        key,
        status: 'unreadable',
        checked: false,
        categoryId: null,
        currencyMismatch: false,
        records: [],
        duplicateOf: null,
        validates: null,
        changedFrom: null,
        pending: first.pending,
        planned: false,
        series: null,
        shown,
      }
    }
    const records: ResolvedRecord[] = []
    for (const record of draft) {
      const recordAccount = target('accounts', record.account)!
      const source = records[0]
      let id = record.id ?? ids.get(record)!
      let value = record.value!
      if (record.counterpart && source) {
        id = derivedId(wallet.idKey, JSON.stringify(['counterpart', source.id]))
        value = convertMoney(
          negateMoney(source.value),
          accountRate.get(source.accountId) ?? wallet.rate,
          accountRate.get(recordAccount) ?? wallet.rate,
        )
      }
      records.push({
        id,
        accountId: recordAccount,
        categoryId:
          (record.category && target('categories', record.category)) ||
          categorise({ ...record, value }),
        labelIds: labelsOf(record),
        datetime: record.datetime!,
        value,
        payee: record.payee,
        description: record.description,
        transferId: record.transferId,
        debtId: record.debtId,
        shareOf: record.shareOf,
        plannedId: record.plannedId,
      })
    }
    // a row of two records is a transfer
    const [out, into] = records
    if (out && into) {
      out.transferId ??= into.id
      into.transferId ??= out.id
    }
    const currency = accountCurrency.get(accountId)
    return {
      key,
      status: 'new',
      checked: true,
      categoryId: records[0]!.categoryId,
      currencyMismatch: Boolean(
        first.currency && currency && first.currency !== currency,
      ),
      records,
      duplicateOf: null,
      validates: null,
      changedFrom: null,
      pending: first.pending,
      planned: first.pending || becomesPlanned(records, now),
      series: null,
      shown,
    }
  })
  await markStored(tx, rows, defaultCategoryId(wallet.idKey, MISSING_PATH))
  // after `markStored`, which finds a stored record by the payee the file writes
  if (options.walletPayees) {
    const named = await createPayeeNamer(tx, wallet.id)
    // a row paying a planned payment already took its payee
    for (const row of rows.filter((one) => !one.validates?.payee)) {
      row.shown.payee = named(row.shown.payee)
      for (const record of row.records) {
        record.payee = named(record.payee)
      }
    }
  }

  const extras = options.extras?.(target, categorise) ?? new Map()
  const required = new Set<string>(
    options.keepCreated
      ? Object.values(created).flatMap((map: Map<string, unknown>) => [
          ...map.keys(),
        ])
      : [],
  )
  for (const row of [...extras.values()].flat()) {
    for (const column of [
      'accountId',
      'toAccountId',
      'categoryId',
      'labelId',
    ]) {
      if (typeof row[column] === 'string') {
        required.add(row[column])
      }
    }
  }
  const series = await detectSeries(tx, wallet, rows, extras, now)
  for (const one of series) {
    for (const payment of one.payments) {
      if (payment.row !== null) {
        rows[payment.row]!.series = one.key
      }
    }
  }
  return { wallet, rows, created, required, extras, series }
}

/**
 * Set the status of each row the wallet already holds, and uncheck it
 *
 * A row matches stored records or a planned payment by the ids of all its records, then a stored record by content, then an occurrence of a planned payment, see `matchPlanned`. A record entered by hand with the same amount a few days away makes the nearest row a possible duplicate. Each record matches one row at most
 *
 * @param missingId Id of the wallet's Missing category
 */
async function markStored(
  tx: LocalDb | LocalTx,
  rows: ReviewedRow[],
  missingId: string,
) {
  const readable = rows.filter((row) => row.status === 'new')
  if (readable.length === 0) {
    return
  }
  const byId = new Map<string, boolean>()
  const ids = readable.flatMap((row) => row.records.map((record) => record.id))
  for (const chunk of queryChunks(ids)) {
    const stored = await tx
      .select({ id: schema.records.id, deleted: schema.records.deleted })
      .from(schema.records)
      .where(inArray(schema.records.id, chunk))
    stored.forEach((record) => byId.set(record.id, record.deleted))
    // we don't restore a deleted planned payment
    const planned = await tx
      .select({ id: schema.planned.id })
      .from(schema.planned)
      .where(inArray(schema.planned.id, chunk))
    planned.forEach((row) => byId.set(row.id, false))
  }
  const times = readable.map((row) => row.records[0]!.datetime.getTime())
  const accountIds = [
    ...new Set(readable.map((row) => row.records[0]!.accountId)),
  ]
  const candidates = await tx
    .select()
    .from(schema.records)
    .where(
      and(
        inArray(schema.records.accountId, accountIds),
        not(schema.records.deleted),
        between(
          schema.records.datetime,
          new Date(Math.min(...times) - ONE_TIME_WINDOW),
          new Date(Math.max(...times) + ONE_TIME_WINDOW),
        ),
      ),
    )
  const oneTime = new Set<string>()
  const plannedIds = [
    ...new Set(candidates.flatMap((record) => record.plannedId ?? [])),
  ]
  for (const chunk of queryChunks(plannedIds)) {
    const plans = await tx
      .select({ id: schema.planned.id })
      .from(schema.planned)
      .where(
        and(
          inArray(schema.planned.id, chunk),
          isNull(schema.planned.recurrenceRule),
        ),
      )
    plans.forEach((planned) => oneTime.add(planned.id))
  }
  const taken = new Set<string>()
  const set = (row: ReviewedRow, status: RowStatus, recordId?: string) => {
    row.status = status
    row.checked = false
    if (recordId) {
      taken.add(recordId)
    }
  }
  for (const row of readable) {
    // a planned row is stored as one planned payment, under the id of its first record
    const rowIds = (row.planned ? row.records.slice(0, 1) : row.records).map(
      (record) => record.id,
    )
    const held = rowIds.filter((id) => byId.has(id))
    if (held.length === 0) {
      continue
    }
    // importing the row again restores a deleted or missing half of a transfer
    const whole =
      held.length === rowIds.length && held.every((id) => !byId.get(id))
    set(row, whole ? 'imported' : 'deleted')
    held.forEach((id) => taken.add(id))
  }
  const sameValue = (record: schema.Record, row: ReviewedRow) =>
    record.accountId === row.records[0]!.accountId &&
    moneyToNumber(record.value) === moneyToNumber(row.records[0]!.value)
  for (const row of readable.filter((one) => one.status === 'new')) {
    const first = row.records[0]!
    const match = candidates.find(
      (record) =>
        !taken.has(record.id) &&
        sameValue(record, row) &&
        record.datetime.getTime() === first.datetime.getTime() &&
        record.payee === first.payee &&
        record.description === first.description,
    )
    if (match) {
      set(row, 'imported', match.id)
    }
  }
  await matchPlanned(tx, readable, taken, missingId)
  // a stored payment of a one-time planned payment, such as a pending payment the user validated, may be the row booked at another amount
  const window = (record: schema.Record, row: ReviewedRow) =>
    sameValue(record, row)
      ? DUPLICATE_WINDOW
      : record.plannedId &&
          oneTime.has(record.plannedId) &&
          record.accountId === row.records[0]!.accountId &&
          payeeKey(record) !== null &&
          payeeKey(record) === payeeKey(row.records[0]!)
        ? ONE_TIME_WINDOW
        : null
  const pairs = readable
    .filter((row) => row.status === 'new' && !row.validates)
    .flatMap((row) =>
      candidates
        .filter((record) => !taken.has(record.id))
        .map((record) => ({
          row,
          record,
          window: window(record, row),
          exact: sameValue(record, row),
          distance: Math.abs(
            record.datetime.getTime() - row.records[0]!.datetime.getTime(),
          ),
        })),
    )
    .filter((pair) => pair.window !== null && pair.distance <= pair.window)
    .sort(
      (a, b) => Number(b.exact) - Number(a.exact) || a.distance - b.distance,
    )
  for (const { row, record } of pairs) {
    if (row.status === 'new' && !taken.has(record.id)) {
      set(row, 'duplicate', record.id)
      row.duplicateOf = record
    }
  }
}

/**
 * Point each new row at the occurrence of a planned payment it pays, so importing it validates the occurrence
 *
 * A row pays an occurrence of a planned payment on its account with the same amount, at most `DUPLICATE_WINDOW` away. With the same payee, the amount may differ by `AMOUNT_TOLERANCE` and the row be up to `paymentWindow` away. The nearest pairs go first. Each occurrence takes one row at most, and a dismissed one none. We leave out transfers, debts, rows already in a planned payment and rows becoming planned payments themselves
 *
 * The row's record takes the occurrence's id, and the planned payment's category, labels and payee. A planned payment under Missing leaves the row its own category. It replaces the record the occurrence holds when that record is still the planned payment's own, as `materialiseDue` writes it. Any other live record already paid the occurrence. When that record has the row's date and description, it is the row imported before. A record the user deleted stays deleted unless the user picks the row
 *
 * @param taken Ids of the stored records other rows matched. We add the records we match
 */
async function matchPlanned(
  tx: LocalDb | LocalTx,
  rows: ReviewedRow[],
  taken: Set<string>,
  missingId: string,
) {
  const open = rows.filter(
    (row) =>
      row.status === 'new' &&
      !row.planned &&
      row.records.length === 1 &&
      !row.records[0]!.plannedId,
  )
  if (open.length === 0) {
    return
  }
  const times = open.map((row) => row.records[0]!.datetime.getTime())
  const plans = await tx
    .select()
    .from(schema.planned)
    .where(
      and(
        inArray(schema.planned.accountId, [
          ...new Set(open.map((row) => row.records[0]!.accountId)),
        ]),
        not(schema.planned.deleted),
        isNull(schema.planned.toAccountId),
        isNull(schema.planned.debtId),
      ),
    )
  const occurrences = plans.flatMap((planned) => {
    const zone = plannedZone(planned)
    const recurrence =
      planned.recurrenceRule &&
      parseRecurrence(planned.recurrenceRule, planned.startDate, zone)
    const window = recurrence ? paymentWindow(recurrence) : ONE_TIME_WINDOW
    const reach = Math.max(window, DUPLICATE_WINDOW)
    return occurrencesBetween(
      planned.startDate,
      planned.recurrenceRule,
      new Date(Math.min(...times) - reach),
      new Date(Math.max(...times) + reach + 1),
      zone,
    ).map((date) => ({
      planned,
      window,
      date,
      recordId: occurrenceId(planned.idKey, date, 'records'),
      entryId: occurrenceId(planned.idKey, date, 'entry'),
    }))
  })
  const stored = new Map<string, schema.Record>()
  const dismissed = new Set<string>()
  for (const chunk of queryChunks(occurrences.map((one) => one.recordId))) {
    const held = await tx
      .select()
      .from(schema.records)
      .where(inArray(schema.records.id, chunk))
    held.forEach((record) => stored.set(record.id, record))
  }
  for (const chunk of queryChunks(occurrences.map((one) => one.entryId))) {
    const entries = await tx
      .select({ id: schema.plannedEntries.id })
      .from(schema.plannedEntries)
      .where(
        and(
          inArray(schema.plannedEntries.id, chunk),
          not(schema.plannedEntries.deleted),
        ),
      )
    entries.forEach((entry) => dismissed.add(entry.id))
  }

  // for a one-time planned payment, a row of another amount is the booked payment, not the row imported before
  const sameRow = (
    held: schema.Record,
    record: ResolvedRecord,
    planned: schema.Planned,
  ) =>
    held.datetime.getTime() === record.datetime.getTime() &&
    held.description === record.description &&
    (planned.recurrenceRule !== null ||
      moneyToNumber(held.value) === moneyToNumber(record.value))
  const free = (
    occurrence: (typeof occurrences)[number],
    record: ResolvedRecord,
  ) => {
    const held = stored.get(occurrence.recordId)
    return (
      !held ||
      held.deleted ||
      sameRow(held, record, occurrence.planned) ||
      (held.datetime.getTime() === occurrence.date.getTime() &&
        held.description === occurrence.planned.description)
    )
  }
  const pays = (
    occurrence: (typeof occurrences)[number],
    record: ResolvedRecord,
    distance: number,
  ) => {
    const { planned } = occurrence
    const exact =
      moneyToNumber(planned.value) === moneyToNumber(record.value) &&
      distance <= DUPLICATE_WINDOW
    // a one-time planned payment, such as a pending payment, may be booked at another amount
    const samePayee =
      payeeKey(planned) !== null &&
      payeeKey(planned) === payeeKey(record) &&
      (!planned.recurrenceRule || nearAmount(record.value, planned.value)) &&
      distance <= occurrence.window
    return exact || samePayee
  }
  const pairs = open
    .flatMap((row) => {
      const record = row.records[0]!
      return occurrences.flatMap((occurrence) => {
        const distance = Math.abs(
          occurrence.date.getTime() - record.datetime.getTime(),
        )
        return occurrence.planned.accountId === record.accountId &&
          !dismissed.has(occurrence.entryId) &&
          !taken.has(occurrence.recordId) &&
          pays(occurrence, record, distance) &&
          free(occurrence, record)
          ? [
              {
                row,
                occurrence,
                distance,
                exact:
                  moneyToNumber(occurrence.planned.value) ===
                  moneyToNumber(record.value),
              },
            ]
          : []
      })
    })
    // pending payments at one payee pair with the booked rows of their own amount before nearer ones
    .sort(
      (a, b) => Number(b.exact) - Number(a.exact) || a.distance - b.distance,
    )
  const matched: typeof pairs = []
  for (const pair of pairs) {
    if (!pair.row.validates && !taken.has(pair.occurrence.recordId)) {
      pair.row.validates = pair.occurrence.planned
      taken.add(pair.occurrence.recordId)
      matched.push(pair)
    }
  }
  if (matched.length === 0) {
    return
  }

  const plannedLabels = await tx
    .select()
    .from(schema.plannedLabels)
    .where(
      and(
        inArray(
          schema.plannedLabels.plannedId,
          matched.map(({ occurrence }) => occurrence.planned.id),
        ),
        not(schema.plannedLabels.deleted),
      ),
    )
  const recordLabels = await tx
    .select()
    .from(schema.recordLabels)
    .where(
      and(
        inArray(
          schema.recordLabels.recordId,
          matched.map(({ occurrence }) => occurrence.recordId),
        ),
        not(schema.recordLabels.deleted),
      ),
    )
  for (const { row, occurrence } of matched) {
    const { planned } = occurrence
    const record = row.records[0]!
    const held = stored.get(occurrence.recordId)
    if (held && !held.deleted && sameRow(held, record, planned)) {
      row.status = 'imported'
      row.checked = false
      continue
    }
    // the record replaced keeps what the user gave it when validating the occurrence
    const live = held && !held.deleted ? held : null
    const base = live ?? planned
    // a planned payment under Missing takes the row's category instead, see `categorisePlanned`
    const categoryId =
      base.categoryId === missingId ? row.categoryId : base.categoryId
    Object.assign(record, {
      id: occurrence.recordId,
      plannedId: planned.id,
      categoryId,
      labelIds: live
        ? recordLabels
            .filter((link) => link.recordId === live.id)
            .map((link) => link.labelId)
        : plannedLabels
            .filter((link) => link.plannedId === planned.id)
            .map((link) => link.labelId),
      payee: base.payee ?? record.payee,
    })
    row.categoryId = categoryId
    const before = base.value
    if (
      !planned.recurrenceRule &&
      moneyToNumber(before) !== moneyToNumber(record.value)
    ) {
      row.changedFrom = before
      row.checked = false
    }
    if (held?.deleted) {
      row.status = 'deleted'
      row.checked = false
    }
  }
}

/**
 * Review the rows read from a spreadsheet
 *
 * @param unnamedAccount Name of the account created for rows without one
 */
export async function reviewSheet(
  tx: LocalDb | LocalTx,
  options: {
    wallet: ImportWallet
    rows: SourceRow[]
    decisions: Decisions
    autoCategorise: boolean
    walletPayees: boolean
    rates?: Map<string, string>
    unnamedAccount?: string
  },
): Promise<Review> {
  const sources = sheetSources(options.rows)
  for (const account of sources.accounts) {
    account.name ||= options.unnamedAccount ?? ''
  }
  const transfers = await findKeyedCategory(tx, options.wallet.id, TRANSFERS)
  return reviewDrafts(tx, {
    wallet: options.wallet,
    sources,
    decisions: options.decisions,
    autoCategorise: options.autoCategorise,
    walletPayees: options.walletPayees,
    rates: options.rates,
    drafts: sheetDrafts(options.rows, options.decisions, transfers),
  })
}

/**
 * Get the rows of a spreadsheet as drafts, the two records of a transfer in one draft
 *
 * Two rows naming each other's account are a transfer, when one takes the money out and the other puts it in. In a file that never names the other account, two transfers in and out of different accounts are a transfer when their amounts are opposite. When the file writes them in different currencies, they must happen at the same moment instead. All pairs are at most `DUPLICATE_WINDOW` apart, pairs of opposite amounts first, then the nearest. A transfer to an account without a matching row gets a counterpart in that account. A transfer without another account stays alone
 *
 * A row is a transfer when the file says so, or when the user mapped its category to the wallet's Transfers category. Its records go under that category
 *
 * @param transfers Id of the wallet's Transfers category. Null if it was deleted
 */
function sheetDrafts(
  rows: SourceRow[],
  decisions: Decisions,
  transfers: string | null,
): DraftRow[] {
  const draft = (row: SourceRow, transfer: boolean): DraftRecord => ({
    id: null,
    account: row.account ?? '',
    category: (transfer && transfers) || sheetCategory(row),
    labels: row.labels,
    datetime: row.datetime,
    value: row.value,
    payee: row.payee,
    description: row.description,
    currency: row.currency,
    text: row.text,
    transferId: null,
    debtId: null,
    plannedId: null,
    counterpart: false,
    pending: row.pending,
  })
  const isTransfer = rows.map(
    (row) =>
      row.transfer ||
      Boolean(
        transfers &&
        row.category &&
        decisions.categories.get(sheetCategory(row)!) === transfers,
      ),
  )
  const accountOf = (row: SourceRow) => row.account ?? ''
  const opposite = (a: SourceRow, b: SourceRow) =>
    isZeroMoney(addMoney(a.value!, b.value!))
  const pairs = (a: SourceRow, b: SourceRow) => {
    if (
      accountOf(a) === accountOf(b) ||
      moneySign(a.value!) === moneySign(b.value!)
    ) {
      return false
    }
    if (a.toAccount || b.toAccount) {
      return (
        (a.toAccount ?? accountOf(b)) === accountOf(b) &&
        (b.toAccount ?? accountOf(a)) === accountOf(a)
      )
    }
    // two currencies have no amounts to match, so the two halves must be written at the same moment
    const converted =
      Boolean(a.currency && b.currency && a.currency !== b.currency) &&
      a.datetime!.getTime() === b.datetime!.getTime()
    return converted || opposite(a, b)
  }
  // a pending row becomes a planned payment. A planned payment can't be one half of a transfer
  const candidates = rows.flatMap((row, i) =>
    isTransfer[i] && !row.pending && row.datetime && row.value !== null
      ? [i]
      : [],
  )
  const options = candidates
    .flatMap((a, n) =>
      candidates.slice(n + 1).map((b) => ({
        a,
        b,
        distance: Math.abs(
          rows[a]!.datetime!.getTime() - rows[b]!.datetime!.getTime(),
        ),
        // amounts in one currency match exactly, so such a pair beats a nearer one
        mismatch: Number(!opposite(rows[a]!, rows[b]!)),
      })),
    )
    .filter(
      ({ a, b, distance }) =>
        distance <= DUPLICATE_WINDOW && pairs(rows[a]!, rows[b]!),
    )
    .sort((x, y) => x.mismatch - y.mismatch || x.distance - y.distance)
  const partner = new Map<number, number>()
  for (const { a, b } of options) {
    if (!partner.has(a) && !partner.has(b)) {
      partner.set(a, b)
      partner.set(b, a)
    }
  }
  return rows.flatMap((row, i): DraftRow[] => {
    const other = partner.get(i)
    if (other !== undefined) {
      return other > i ? [[draft(row, true), draft(rows[other]!, true)]] : []
    }
    if (!isTransfer[i] || !row.toAccount || row.toAccount === accountOf(row)) {
      return [[draft(row, isTransfer[i]!)]]
    }
    return [
      [
        draft(row, true),
        {
          ...draft(row, true),
          account: row.toAccount,
          labels: [],
          currency: null,
          value: row.value && negateMoney(row.value),
          counterpart: true,
        },
      ],
    ]
  })
}

/**
 * Write `rows` of a review in one transaction, with the accounts, categories and labels they use that the import creates
 *
 * A record imported before and deleted since is restored. A stored record that isn't deleted stays as it is. The exception is a row validating an occurrence of a planned payment: its record replaces the stored one. A planned row is written as a planned payment instead, see `ReviewedRow.planned`
 *
 * @throws Error if a row has no category
 */
export async function writeImport(
  tx: LocalDb | LocalTx,
  review: Review,
  rows: ReviewedRow[],
) {
  const withCategory = (row: ReviewedRow) =>
    row.records.map((record) => ({ ...record, categoryId: row.categoryId! }))
  const used = new Set(review.required)
  for (const record of rows.flatMap(withCategory)) {
    if (!record.categoryId) {
      throw new Error(`Record ${record.id} has no category`)
    }
    used.add(record.accountId)
    used.add(record.categoryId)
    record.labelIds.forEach((id) => used.add(id))
  }
  // a created category needs its created parents
  for (const id of [...used]) {
    let parent = review.created.categories.get(id)?.categoryId
    while (parent && review.created.categories.has(parent)) {
      used.add(parent)
      parent = review.created.categories.get(parent)!.categoryId
    }
  }
  const pick = <T>(created: Map<string, T>) =>
    [...created].filter(([id]) => used.has(id)).map(([, row]) => row)

  await tx.transaction(async (inner) => {
    const accounts = pick(review.created.accounts)
    if (accounts.length > 0) {
      await inner.insert(schema.accounts).values(accounts)
    }
    // parents first
    const categories = pick(review.created.categories).sort(
      (a, b) => depth(review.created, a.id!) - depth(review.created, b.id!),
    )
    if (categories.length > 0) {
      // a category we create may have been deleted under the same id, such as Missing
      await inner
        .insert(schema.categories)
        .values(categories)
        .onConflictDoUpdate({
          target: schema.categories.id,
          set: buildConflictUpdateColumns(schema.categories, [
            'categoryId',
            'deleted',
          ]),
        })
    }
    const labels = pick(review.created.labels)
    if (labels.length > 0) {
      await inner.insert(schema.labels).values(labels)
    }
    for (const [table, list] of review.extras) {
      if (list.length > 0) {
        await inner
          .insert(table.table)
          .values(list as never)
          .onConflictDoNothing()
      }
    }
    for (const row of rows.filter((one) => one.planned)) {
      const records = withCategory(row)
      const made = plannedFromRecords(records, {
        id: records[0]!.id,
        idKey: newIdKey(),
        labelIds: records.flatMap((record) => record.labelIds),
      })
      // a planned payment imported before is left as it is, even deleted
      await inner
        .insert(schema.planned)
        .values({
          ...made.planned,
          autoValidate: !row.pending,
        } as typeof schema.planned.$inferInsert)
        .onConflictDoNothing()
      if (made.labels.length > 0) {
        await inner
          .insert(schema.plannedLabels)
          .values(made.labels as (typeof schema.plannedLabels.$inferInsert)[])
          .onConflictDoNothing()
      }
    }
    const paying = await writeSeries(inner, review.series, rows)
    const replaces = (row: ReviewedRow) =>
      row.validates !== null && row.status === 'new'
    for (const replacing of [false, true]) {
      await insertRecords(
        inner,
        rows
          .filter((row) => !row.planned && replaces(row) === replacing)
          .flatMap(withCategory)
          .map((record) => ({
            input: {
              accountId: record.accountId,
              categoryId: record.categoryId,
              labelIds: record.labelIds,
              value: record.value,
              payee: record.payee,
              description: record.description,
              datetime: record.datetime,
            },
            links: {
              transferId: record.transferId,
              debtId: record.debtId,
              shareOf: record.shareOf,
              id: record.id,
              plannedId: record.plannedId,
              ...paying.get(record.id),
            },
          })),
        replacing ? 'replace' : 'keep',
      )
    }
  })
}

/**
 * Write the planned payment of each series with at least one row among `rows`, and link its payments to it
 *
 * The planned payment copies the latest of those rows. A stored record keeps its id, and we dismiss its occurrence, like `makeRecordRecurring` does. We also dismiss every other unpaid occurrence up to the latest payment, such as one the payments missed or the one of a row the user left out. So nothing before the latest payment waits for validation
 *
 * @returns The new id and planned payment of each record in a series, by the id the review gave the record
 */
async function writeSeries(
  tx: LocalTx,
  series: DetectedSeries[],
  rows: ReviewedRow[],
) {
  const byKey = new Map(rows.map((row) => [row.key, row]))
  const paying = new Map<string, { id: string; plannedId: string }>()
  for (const { planned, payments, unpaid } of series) {
    const written = payments.filter(
      (payment) => payment.row !== null && byKey.has(payment.row),
    )
    const latest = written.at(-1)
    if (!latest) {
      continue
    }
    const row = byKey.get(latest.row!)!
    const made = plannedFromRecords(
      row.records.map((record) => ({ ...record, categoryId: row.categoryId! })),
      {
        id: planned.id,
        idKey: planned.idKey,
        labelIds: row.records[0]!.labelIds,
      },
    )
    await tx
      .insert(schema.planned)
      .values({
        ...made.planned,
        ...planned,
        autoValidate: false,
      } as typeof schema.planned.$inferInsert)
      .onConflictDoNothing()
    if (made.labels.length > 0) {
      await tx
        .insert(schema.plannedLabels)
        .values(made.labels as (typeof schema.plannedLabels.$inferInsert)[])
        .onConflictDoNothing()
    }
    for (const payment of written) {
      paying.set(payment.recordId, {
        id: occurrenceId(planned.idKey, payment.date, 'records'),
        plannedId: planned.id,
      })
    }
    const stored = payments.filter((payment) => payment.row === null)
    if (stored.length > 0) {
      await tx
        .update(schema.records)
        .set({ plannedId: planned.id })
        .where(
          inArray(
            schema.records.id,
            stored.map((payment) => payment.recordId),
          ),
        )
    }
    const dismissed = [
      ...payments
        .filter((payment) => !written.includes(payment))
        .map((payment) => payment.date),
      ...unpaid,
    ]
    if (dismissed.length > 0) {
      await tx
        .insert(schema.plannedEntries)
        .values(
          dismissed.map((date) => ({
            id: occurrenceId(planned.idKey, date, 'entry'),
            plannedId: planned.id,
            plannedDate: date,
          })),
        )
        .onConflictDoNothing()
    }
  }
  return paying
}

function depth(created: Created, id: string): number {
  const parent = created.categories.get(id)?.categoryId
  return parent && created.categories.has(parent)
    ? depth(created, parent) + 1
    : 0
}
