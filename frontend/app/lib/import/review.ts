import { and, between, eq, inArray, not } from 'drizzle-orm'
import { Duration } from 'luxon'
import * as schema from '~/db/schema'
import type { ClientSyncTable, Row } from '~/sync/registry'
import type { LocalDb, LocalTx } from '~/sync/store'
import { nameColor, queryChunks } from '~/utils'
import {
  categoryDepth,
  MAX_CATEGORY_DEPTH,
  NEW_CATEGORY_COLOR,
  NEW_CATEGORY_ICON,
} from '../categories'
import { parseCurrency, standardDecimals } from '../currencies'
import { moneyDecimals, moneyToNumber, type Money } from '../money'
import { insertRecords } from '../records'
import { derivedId, newIdKey } from '../uuid'
import { createCategoriser, type Categoriser } from './categorise'
import { becomesPlanned, plannedFromRecords } from './future'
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
  plannedId: string | null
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
   * True to write the records as a one-time planned payment that records itself on their date, see `becomesPlanned`. It takes the id of the first record
   */
  planned: boolean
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
}

// a record entered by hand matches a row this many days away
const DUPLICATE_WINDOW = Duration.fromObject({ days: 3 }).toMillis()

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function sameName(a: string, b: string): boolean {
  return fold(a.trim()) === fold(b.trim())
}

/**
 * List the accounts, categories and labels the rows of a spreadsheet name, each by its name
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
    if (row.category) {
      categories.set(row.category, { id: row.category, name: row.category })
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
 * Get the id of a spreadsheet row's record, so importing the same row again finds it
 *
 * @param n How many identical rows come before it in the file, so they don't share an id
 */
function importedId(
  idKey: Uint8Array,
  accountId: string,
  draft: DraftRecord,
  n: number,
): string {
  const key = [
    'import',
    accountId,
    draft.datetime!.toISOString(),
    draft.value,
    draft.text,
    n,
  ]
  return derivedId(idKey, JSON.stringify(key))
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
    const given =
      source.currency ?? values.find((draft) => draft.currency)?.currency
    const currency =
      (given &&
        parseCurrency(given, [
          wallet.currency,
          ...own.accounts.map((account) => account.currency),
        ])) ||
      wallet.currency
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
      // a currency new to the wallet starts at one unit of the main currency. The user corrects it on the account
      rate: shared?.rate ?? wallet.rate,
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
  const now = new Date()
  const labelsOf = (draft: DraftRecord) =>
    draft.labels.flatMap((label) => target('labels', label) ?? [])

  // identical rows of one file get different ids
  const seen = new Map<string, number>()
  const rows: ReviewedRow[] = drafts.map((draft, key) => {
    const [first] = draft as [DraftRecord]
    const accountId = target('accounts', first.account)!
    const shown = { ...first, accountId, labelIds: labelsOf(first) }
    if (draft.some((record) => !record.datetime || record.value === null)) {
      return {
        key,
        status: 'unreadable',
        checked: false,
        categoryId: null,
        currencyMismatch: false,
        records: [],
        planned: false,
        shown,
      }
    }
    const records = draft.map((record) => {
      const recordAccount = target('accounts', record.account)!
      let id = record.id
      if (!id) {
        const identity = JSON.stringify([
          recordAccount,
          record.datetime,
          record.value,
          record.text,
        ])
        const n = seen.get(identity) ?? 0
        seen.set(identity, n + 1)
        id = importedId(wallet.idKey, recordAccount, record, n)
      }
      return {
        id,
        accountId: recordAccount,
        categoryId:
          (record.category && target('categories', record.category)) ||
          categorise({ ...record, value: record.value! }),
        labelIds: labelsOf(record),
        datetime: record.datetime!,
        value: record.value!,
        payee: record.payee,
        description: record.description,
        transferId: record.transferId,
        debtId: record.debtId,
        plannedId: record.plannedId,
      }
    })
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
      planned: becomesPlanned(records, now),
      shown,
    }
  })
  await markStored(tx, rows)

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
  return { wallet, rows, created, required, extras }
}

/**
 * Set the status of each row the wallet already holds, and uncheck it
 *
 * A row matches a stored record or planned payment by id, then a stored record by content. A record entered by hand with the same amount a few days away makes the nearest row a possible duplicate. Each record matches one row at most
 */
async function markStored(tx: LocalDb | LocalTx, rows: ReviewedRow[]) {
  const readable = rows.filter((row) => row.status === 'new')
  if (readable.length === 0) {
    return
  }
  const byId = new Map<string, boolean>()
  for (const chunk of queryChunks(readable.map((row) => row.records[0]!.id))) {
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
          new Date(Math.min(...times) - DUPLICATE_WINDOW),
          new Date(Math.max(...times) + DUPLICATE_WINDOW),
        ),
      ),
    )
  const taken = new Set<string>()
  const set = (row: ReviewedRow, status: RowStatus, recordId?: string) => {
    row.status = status
    row.checked = false
    if (recordId) {
      taken.add(recordId)
    }
  }
  for (const row of readable) {
    const id = row.records[0]!.id
    if (byId.has(id)) {
      set(row, byId.get(id) ? 'deleted' : 'imported', id)
    }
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
  const pairs = readable
    .filter((row) => row.status === 'new')
    .flatMap((row) =>
      candidates
        .filter((record) => !taken.has(record.id) && sameValue(record, row))
        .map((record) => ({
          row,
          record,
          distance: Math.abs(
            record.datetime.getTime() - row.records[0]!.datetime.getTime(),
          ),
        })),
    )
    .filter((pair) => pair.distance <= DUPLICATE_WINDOW)
    .sort((a, b) => a.distance - b.distance)
  for (const { row, record } of pairs) {
    if (row.status === 'new' && !taken.has(record.id)) {
      set(row, 'duplicate', record.id)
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
    unnamedAccount?: string
  },
): Promise<Review> {
  const sources = sheetSources(options.rows)
  for (const account of sources.accounts) {
    account.name ||= options.unnamedAccount ?? ''
  }
  return reviewDrafts(tx, {
    wallet: options.wallet,
    sources,
    decisions: options.decisions,
    autoCategorise: options.autoCategorise,
    drafts: options.rows.map((row) => [
      {
        id: null,
        account: row.account ?? '',
        category: row.category,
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
      },
    ]),
  })
}

/**
 * Write `rows` of a review in one transaction, with the accounts, categories and labels they use that the import creates
 *
 * A record imported before and deleted since is restored. One stored and not deleted is left as it is. A planned row is written as a planned payment instead, see `ReviewedRow.planned`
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
      await inner.insert(schema.categories).values(categories)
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
        .values(made.planned as typeof schema.planned.$inferInsert)
        .onConflictDoNothing()
      if (made.labels.length > 0) {
        await inner
          .insert(schema.plannedLabels)
          .values(made.labels as (typeof schema.plannedLabels.$inferInsert)[])
          .onConflictDoNothing()
      }
    }
    await insertRecords(
      inner,
      rows
        .filter((row) => !row.planned)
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
            id: record.id,
            transferId: record.transferId,
            debtId: record.debtId,
            plannedId: record.plannedId,
          },
        })),
      true,
    )
  })
}

function depth(created: Created, id: string): number {
  const parent = created.categories.get(id)?.categoryId
  return parent && created.categories.has(parent)
    ? depth(created, parent) + 1
    : 0
}
