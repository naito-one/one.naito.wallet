import { DateTime } from 'luxon'
import type * as schema from '~/db/schema'
import {
  contentRows,
  syncTables,
  WALLET_TABLES,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import type { TextFile } from '~/utils'
import {
  categoryAncestors,
  categorySubtree,
  defaultNames,
  shownCategoryName,
  PROTECTED_KEYS,
  TRANSFERS,
} from './categories'
import { FORMAT_NAME, buildWalletExport } from './import/one.naito.wallet'
import { moneyText, type Money } from './money'
import { plannedZone } from './planned'
import { occurrencesBetween } from './recurrence'
import {
  filterRange,
  matchesRecordFilter,
  NO_LABELS,
  type RecordFilter,
} from './recordFilter'
import { rangeDates, SPANS, type Range } from './spans'

/**
 * Get the label ids of each row, from a link table
 */
function labelsByParent(
  links: Row[],
  parentKey: string,
): Map<string, Set<string>> {
  const labels = new Map<string, Set<string>>()
  for (const link of links) {
    const parent = link[parentKey] as string
    const carried = labels.get(parent) ?? new Set<string>()
    carried.add(link.labelId as string)
    labels.set(parent, carried)
  }
  return labels
}

// the records page does this in SQL
function matchesText(row: Row, text: string): boolean {
  const search = text.trim().toLowerCase()
  if (search.length === 0) {
    return true
  }
  const payee = ((row.payee as string | null) ?? '').toLowerCase()
  const description = ((row.description as string | null) ?? '').toLowerCase()
  return payee.includes(search) || description.includes(search)
}

/**
 * Get the fields of a record or a planned payment used by `matchesRecordFilter`
 */
function filterable(row: Row) {
  return {
    accountId: row.accountId as string,
    categoryId: row.categoryId as string,
    value: row.value as Money,
    // a record's other side is in `transferId`, a planned payment's in `toAccountId`
    transferId:
      ((row.transferId ?? row.toAccountId) as string | undefined) ?? null,
  }
}

/**
 * Select the rows to export for the filter
 *
 * We filter the records, then add every row they reference, and the protected categories. A planned payment is included if one of its records is, or if it has an occurrence in `range`
 *
 * @param contents Every row of the wallet, from `walletContents`
 * @param range Range of the filter's span
 */
export function selectForExport(
  contents: Map<ClientSyncTable, Row[]>,
  filter: RecordFilter,
  range: Range,
): Map<ClientSyncTable, Row[]> {
  const categories = contentRows(contents, 'categories') as schema.Category[]
  const context = {
    categoryIds: categorySubtree(categories, filter.categoryIds),
    transfersId: categories.find((category) => category.key === TRANSFERS)?.id,
  }
  const recordLabels = labelsByParent(
    contentRows(contents, 'record_labels'),
    'recordId',
  )
  const plannedLabels = labelsByParent(
    contentRows(contents, 'planned_labels'),
    'plannedId',
  )

  const keptRecords = contentRows(contents, 'records').filter((row) => {
    const datetime = row.datetime as Date
    return (
      datetime >= range.from &&
      datetime < range.to &&
      matchesText(row, filter.text) &&
      matchesRecordFilter(
        filterable(row),
        filter,
        context,
        recordLabels.get(row.id as string) ?? NO_LABELS,
      )
    )
  })

  const plannedOfRecords = new Set(
    keptRecords.map((row) => row.plannedId as string | null).filter(Boolean),
  )
  const keptPlanned = contentRows(contents, 'planned').filter((row) => {
    if (plannedOfRecords.has(row.id as string)) {
      return true
    }
    const due = occurrencesBetween(
      row.startDate as Date,
      row.recurrenceRule as string | null,
      range.from,
      range.to,
      plannedZone(row as unknown as schema.Planned),
    )
    return (
      due.length > 0 &&
      matchesText(row, filter.text) &&
      matchesRecordFilter(
        filterable(row),
        filter,
        context,
        plannedLabels.get(row.id as string) ?? NO_LABELS,
      )
    )
  })

  const keptRecordIds = new Set(keptRecords.map((row) => row.id as string))
  const keptPlannedIds = new Set(keptPlanned.map((row) => row.id as string))

  const keptPlannedShares = contentRows(contents, 'planned_shares').filter(
    (share) => keptPlannedIds.has(share.plannedId as string),
  )

  const accountIds = new Set<string>()
  const debtIds = new Set(
    keptPlannedShares.map((share) => share.debtId as string),
  )
  const keptCategoryIds = new Set<string>()
  for (const row of [...keptRecords, ...keptPlanned]) {
    accountIds.add(row.accountId as string)
    keptCategoryIds.add(row.categoryId as string)
    if (row.toAccountId) {
      accountIds.add(row.toAccountId as string)
    }
    if (row.debtId) {
      debtIds.add(row.debtId as string)
    }
  }

  // include the parents of each category, because the picker can't show a child without its parent
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  )
  for (const id of [...keptCategoryIds]) {
    for (const ancestor of categoryAncestors(categoryById, id)) {
      keptCategoryIds.add(ancestor.id)
    }
  }
  for (const category of categories) {
    if (category.key && PROTECTED_KEYS.includes(category.key)) {
      keptCategoryIds.add(category.id)
    }
  }

  const labelIds = new Set<string>()
  const keptRecordLabels = contentRows(contents, 'record_labels').filter(
    (link) => keptRecordIds.has(link.recordId as string),
  )
  const keptPlannedLabels = contentRows(contents, 'planned_labels').filter(
    (link) => keptPlannedIds.has(link.plannedId as string),
  )
  for (const link of [...keptRecordLabels, ...keptPlannedLabels]) {
    labelIds.add(link.labelId as string)
  }

  const kept: Partial<Record<SyncTableName, Row[]>> = {
    accounts: contentRows(contents, 'accounts').filter((row) =>
      accountIds.has(row.id as string),
    ),
    categories: categories.filter((category) =>
      keptCategoryIds.has(category.id),
    ) as unknown as Row[],
    labels: contentRows(contents, 'labels').filter((row) =>
      labelIds.has(row.id as string),
    ),
    debts: contentRows(contents, 'debts').filter((row) =>
      debtIds.has(row.id as string),
    ),
    planned: keptPlanned,
    planned_entries: contentRows(contents, 'planned_entries').filter((row) =>
      keptPlannedIds.has(row.plannedId as string),
    ),
    planned_labels: keptPlannedLabels,
    planned_shares: keptPlannedShares,
    records: keptRecords,
    record_labels: keptRecordLabels,
  }

  return inUploadOrder((name) => kept[name] ?? [])
}

/**
 * Sort the selection in upload order, so references can be stored in order on import
 */
function inUploadOrder(
  rows: (name: SyncTableName) => Row[],
): Map<ClientSyncTable, Row[]> {
  const selection = new Map<ClientSyncTable, Row[]>()
  for (const name of WALLET_TABLES) {
    selection.set(syncTables[name], rows(name))
  }
  return selection
}

/**
 * Select every row of the wallet, including unused ones
 *
 * @param contents Every row of the wallet, from `walletContents`
 */
export function selectWholeWallet(
  contents: Map<ClientSyncTable, Row[]>,
): Map<ClientSyncTable, Row[]> {
  return inUploadOrder((name) => contentRows(contents, name))
}

export function exportedRecordCount(
  selection: Map<ClientSyncTable, Row[]>,
): number {
  return selection.get(syncTables.records)?.length ?? 0
}

/**
 * Format of an export file. `json` is a file the app can import, `csv` holds only the records, for spreadsheets
 */
export type ExportFormat = 'json' | 'csv'

/**
 * Get the name of the export file, with the wallet name, what the file covers and the format, so backups sort by wallet then date
 *
 * A whole wallet is named after the day it was written. A filtered export is named after the days of its span. A filtered export of all time is marked as filtered instead, so it never takes the name of a full backup
 *
 * Falls back to `wallet` when nothing of the wallet name is usable, like a name of only emoji
 *
 * @param filter The filter of a filtered export. Left out for the whole wallet
 */
export function exportFileName(
  walletName: string,
  exportedAt: Date,
  format: ExportFormat,
  filter?: RecordFilter,
): string {
  const slug = walletName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const day = DateTime.fromJSDate(exportedAt).toISODate()
  let covered = day
  if (filter && SPANS[filter.spanIndex]!.type === 'all') {
    covered = `filtered-${day}`
  } else if (filter) {
    const { from, to } = rangeDates(filterRange(filter))
    covered = `${from}-to-${to}`
  }
  const extension = format === 'json' ? `${FORMAT_NAME}.json` : 'csv'
  return `${slug || 'wallet'}-${covered}.${extension}`
}

/**
 * Get the export file of the selection, to hand to `saveFiles`
 *
 * @param filter Filter used for the selection. The file name shows its span. Left out for the whole wallet
 */
export function walletExportFile(
  wallet: schema.Wallet,
  selection: Map<ClientSyncTable, Row[]>,
  filter?: RecordFilter,
): TextFile {
  const exportedAt = new Date()
  return {
    name: exportFileName(wallet.name, exportedAt, 'json', filter),
    type: 'application/json',
    text: JSON.stringify(buildWalletExport(wallet, selection, exportedAt)),
  }
}

// always in English. The spreadsheet importer recognises each of these headers
const CSV_HEADERS = [
  'Date',
  'Account',
  'Amount',
  'Currency',
  'Category',
  'Labels',
  'Payee',
  'Description',
]

/**
 * Write a text as a CSV field
 *
 * We prefix a text that a spreadsheet would run as a formula with `'`. We also prefix a text already starting with `'`. The spreadsheet importer drops one leading `'`, so it reads back the original text
 *
 * @param formula False for an amount, which has to stay a number
 */
function csvField(text: string | null, formula = true): string {
  let field = text ?? ''
  if (formula && /^[=+\-@\t\r']/.test(field)) {
    field = `'${field}`
  }
  return /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field
}

function namesById(rows: Row[]): Map<string, string> {
  return new Map(rows.map((row) => [row.id as string, row.name as string]))
}

/**
 * Get the CSV file of the records of the selection, to hand to `saveFiles`
 *
 * Accounts, categories and labels are written by name. A category that kept its default name gets it in the user's language. Planned payments and debts are left out. The two records of a transfer become two unlinked rows
 *
 * @param t Translates a key of the locale files
 * @param filter Filter used for the selection. The file name shows its span. Left out for the whole wallet
 */
export function walletCsvFile(
  wallet: schema.Wallet,
  selection: Map<ClientSyncTable, Row[]>,
  t: (key: string) => string,
  filter?: RecordFilter,
): TextFile {
  const accounts = contentRows(selection, 'accounts') as schema.Account[]
  const accountById = new Map(accounts.map((account) => [account.id, account]))
  const defaults = defaultNames(wallet.idKey)
  const categoryNames = new Map(
    (contentRows(selection, 'categories') as schema.Category[]).map(
      (category) => [category.id, shownCategoryName(category, defaults, t)],
    ),
  )
  const labelNames = namesById(contentRows(selection, 'labels'))
  const recordLabels = labelsByParent(
    contentRows(selection, 'record_labels'),
    'recordId',
  )
  const records = (
    contentRows(selection, 'records') as unknown as schema.Record[]
  ).toSorted(
    (a, b) =>
      a.datetime.getTime() - b.datetime.getTime() ||
      a.created.getTime() - b.created.getTime() ||
      a.id.localeCompare(b.id),
  )
  const lines = records.map((record) => {
    const account = accountById.get(record.accountId)
    const labels = [...(recordLabels.get(record.id) ?? [])]
      .map((id) => labelNames.get(id))
      .filter((name) => name !== undefined)
      .sort()
    return [
      csvField(
        DateTime.fromJSDate(record.datetime).toFormat('yyyy-MM-dd HH:mm:ss'),
      ),
      csvField(account?.name ?? null),
      csvField(moneyText(record.value), false),
      csvField(account?.currency ?? null),
      csvField(categoryNames.get(record.categoryId) ?? null),
      csvField(labels.join(', ')),
      csvField(record.payee),
      csvField(record.description),
    ].join(',')
  })
  const exportedAt = new Date()
  return {
    name: exportFileName(wallet.name, exportedAt, 'csv', filter),
    type: 'text/csv',
    // the byte order mark makes Excel read the file as UTF-8
    text: `\uFEFF${[CSV_HEADERS.join(','), ...lines].join('\r\n')}\r\n`,
  }
}
