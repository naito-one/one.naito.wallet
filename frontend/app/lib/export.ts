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
import { downloadFile } from '~/utils'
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
 * The labels each row of a link table carries, by the row they are linked to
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

// the span and the text are what SQL narrows on the records page, so they are applied here by hand rather than being read off a query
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
 * One row as `matchesRecordFilter` reads it, which is the three fields a record and a planned payment both carry
 */
function filterable(row: Row) {
  return {
    accountId: row.accountId as string,
    categoryId: row.categoryId as string,
    value: row.value as Money,
  }
}

/**
 * The rows an export writes, narrowed to what the user asked for
 *
 * The records are narrowed first, and everything else follows from them: an account, a label, a debt or a category is written because something written names it, so a file of one month of one account carries nothing of the rest of the wallet. The four protected categories are always written, since a wallet cannot store a transfer or an opening balance without them
 *
 * A planned payment is written when a record of it is, and also when it has an occurrence inside the span, so a schedule the user has not validated yet is still in the backup. Whatever that planned payment names is then written too
 *
 * @param contents Every row of the wallet, as `walletContents` reads them
 * @param range The span the filter's span picker resolved to, passed in rather than read off the filter so the caller holds one answer for both the count it shows and the file it writes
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

  // a category is stored with the ones above it, since a child whose parent is missing is a category the picker cannot show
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
 * The selection in upload order, so a file is read in an order its references can be stored in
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
 * Every row of the wallet, which is what an export of the whole of it writes
 *
 * Nothing is narrowed, so a category, label, account or debt no record names is written too: the file is a copy of the wallet rather than of what the user is looking at
 *
 * @param contents Every row of the wallet, as `walletContents` reads them
 */
export function selectWholeWallet(
  contents: Map<ClientSyncTable, Row[]>,
): Map<ClientSyncTable, Row[]> {
  return inUploadOrder((name) => contentRows(contents, name))
}

/**
 * How many records a selection holds, which is the number the export modal shows
 */
export function exportedRecordCount(
  selection: Map<ClientSyncTable, Row[]>,
): number {
  return selection.get(syncTables.records)?.length ?? 0
}

/**
 * What the downloaded file is called: the wallet, the day it was taken and the format, so a folder of backups sorts by wallet and reads in date order
 *
 * A name with nothing a file name can carry, such as one written only in emoji, falls back to `wallet` rather than to an empty name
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
 * Write the selection to a file the user's browser downloads
 */
export function downloadWalletExport(
  wallet: schema.Wallet,
  selection: Map<ClientSyncTable, Row[]>,
) {
  const exportedAt = new Date()
  downloadFile(
    JSON.stringify(buildWalletExport(wallet, selection, exportedAt)),
    'application/json',
    exportFileName(wallet.name, exportedAt),
  )
}
