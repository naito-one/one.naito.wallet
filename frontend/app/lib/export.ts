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
  PROTECTED_KEYS,
} from './categories'
import { FORMAT_NAME, buildWalletExport } from './import/one.naito.wallet'
import type { Money } from './money'
import { plannedZone } from './planned'
import { occurrencesBetween } from './recurrence'
import {
  matchesRecordFilter,
  NO_LABELS,
  type RecordFilter,
} from './recordFilter'
import type { Range } from './spans'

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
  const categoryIds = categorySubtree(categories, filter.categoryIds)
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
        categoryIds,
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
        categoryIds,
        plannedLabels.get(row.id as string) ?? NO_LABELS,
      )
    )
  })

  const keptRecordIds = new Set(keptRecords.map((row) => row.id as string))
  const keptPlannedIds = new Set(keptPlanned.map((row) => row.id as string))

  const accountIds = new Set<string>()
  const debtIds = new Set<string>()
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
 * Get the name of the export file, with the wallet name, the date and the format, so backups sort by wallet then date
 *
 * Falls back to `wallet` when nothing of the wallet name is usable, like a name of only emoji
 */
export function exportFileName(walletName: string, exportedAt: Date): string {
  const slug = walletName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const day = DateTime.fromJSDate(exportedAt).toISODate()
  return `${slug || 'wallet'}-${day}.${FORMAT_NAME}.json`
}

/**
 * Get the export file of the selection, to hand to `saveFiles`
 */
export function walletExportFile(
  wallet: schema.Wallet,
  selection: Map<ClientSyncTable, Row[]>,
): TextFile {
  const exportedAt = new Date()
  return {
    name: exportFileName(wallet.name, exportedAt),
    type: 'application/json',
    text: JSON.stringify(buildWalletExport(wallet, selection, exportedAt)),
  }
}
