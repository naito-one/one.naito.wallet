import { hexColor, nameColor } from '~/utils'
import type * as schema from '~/db/schema'
import { DEFAULT_CURRENCY, parseCurrency } from '../currencies'
import {
  ADJUSTMENTS,
  DEBTS_PAID,
  DEBTS_RECEIVED,
  CATEGORY_PATHS,
  defaultCategoryRows,
  defaultCategoryId,
  KEYED_CATEGORY_PATHS,
  TRANSFERS,
} from '../categories'
import { toMoney } from '../money'
import {
  deviceZone,
  normaliseRule,
  occurrenceId,
  occurrencesBetween,
} from '../recurrence'
import {
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { newIdKey } from '../uuid'
import {
  RANDOM_IDS,
  type IdSource,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'
import { accountCurrencies } from './rows'

// for every category path missing from the defaults, so we never drop a record
const FALLBACK_PATH = 'Others'

/**
 * Label the wallet-spa user put on outside transfers, because wallet-spa had none. The typo is in the data
 */
const OUTSIDE_TRANSFER_LABEL = 'Outside Tranfer'

/**
 * Fields of a wallet-spa document, without the PouchDB metadata
 */
type Fields = Record<string, unknown>

/**
 * Live documents of a wallet-spa database, by type then by wallet-spa id
 */
type Documents = Map<string, Map<string, Fields>>

/**
 * Get the rows of a table of a dexie export. Undefined if the export has no such table
 */
function tableRows(json: Record<string, unknown>, name: string) {
  const data = json.data as { data?: unknown } | undefined
  if (!Array.isArray(data?.data)) {
    return undefined
  }
  const table = (data.data as { tableName?: unknown; rows?: unknown }[]).find(
    (entry) => entry?.tableName === name,
  )
  if (!Array.isArray(table?.rows)) {
    return undefined
  }
  // a table without an inline key stores each row as [key, value]
  return (table.rows as unknown[]).map((row) =>
    Array.isArray(row) ? row[1] : row,
  ) as Record<string, unknown>[]
}

/**
 * Read the live documents of a dexie export of a wallet-spa database. Null if the file is something else
 *
 * `by-sequence` holds every revision PouchDB wrote. We keep the winning revision listed in `document-store`
 */
function readDocuments(json: unknown): Documents | null {
  if (typeof json !== 'object' || json === null) {
    return null
  }
  const file = json as Record<string, unknown>
  if (file.formatName !== 'dexie') {
    return null
  }
  const revisions = tableRows(file, 'by-sequence')
  const metadata = tableRows(file, 'document-store')
  if (!revisions || !metadata) {
    return null
  }
  const winning = new Set(
    metadata.map((meta) => `${meta?.id}::${meta?.winningRev}`),
  )
  const documents: Documents = new Map()
  for (const revision of revisions) {
    const idRev = revision?._doc_id_rev
    if (
      typeof idRev !== 'string' ||
      !winning.has(idRev) ||
      revision._deleted === true
    ) {
      continue
    }
    // relational-pouch ids look like `<type>_2_<id>`. design and local documents don't match
    const match = /^([a-z]+)_2_(.+)::/.exec(idRev)
    const fields = revision.data
    if (!match || typeof fields !== 'object' || fields === null) {
      continue
    }
    const [, type, id] = match
    let ofType = documents.get(type!)
    if (!ofType) {
      ofType = new Map()
      documents.set(type!, ofType)
    }
    ofType.set(id!, fields as Fields)
  }
  // every wallet-spa database holds at least one wallet
  return documents.has('wallet') ? documents : null
}

function ofType(documents: Documents, type: string): [string, Fields][] {
  return [...(documents.get(type) ?? [])]
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/**
 * Convert a wallet-spa timestamp, in Unix milliseconds
 */
function moment(value: unknown): Date | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? new Date(value)
    : null
}

function amount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function ids(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((id) => typeof id === 'string')
    : []
}

function currencyOf(value: unknown, fallback: string): string {
  return (typeof value === 'string' && parseCurrency(value, [])) || fallback
}

/**
 * Pair every record with the occurrence nearest to it, closest pairs first
 *
 * wallet-spa doesn't store which occurrence a record validated, and the user often recorded it days away from its date
 */
function nearestPairs(
  occurrences: Date[],
  records: { id: string; datetime: Date }[],
): Map<string, Date> {
  const candidates = occurrences.flatMap((date) =>
    records.map((record) => ({
      date,
      record: record.id,
      distance: Math.abs(date.getTime() - record.datetime.getTime()),
    })),
  )
  candidates.sort((a, b) => a.distance - b.distance)
  const paired = new Map<string, Date>()
  const taken = new Set<number>()
  for (const { date, record } of candidates) {
    if (!paired.has(record) && !taken.has(date.getTime())) {
      paired.set(record, date)
      taken.add(date.getTime())
    }
  }
  return paired
}

/**
 * Rows to store from a wallet-spa file, and the number of records in the file. The count excludes the opening balance records we add
 */
interface WalletSpaImport {
  contents: Map<ClientSyncTable, Row[]>
  recordCount: number
}

function buildWalletSpa(
  documents: Documents,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  currency: string,
  sourceIds: IdSource = RANDOM_IDS,
): WalletSpaImport {
  const walletId = wallet.id
  const now = new Date()
  const rows: Partial<Record<SyncTableName, Row[]>> = {}
  const push = (name: SyncTableName, row: Row) => {
    ;(rows[name] ??= []).push(row)
  }

  const categoryOf = (path: string) => defaultCategoryId(wallet.idKey, path)
  const transfersCategory = categoryOf(KEYED_CATEGORY_PATHS[TRANSFERS]!)
  const adjustmentsCategory = categoryOf(KEYED_CATEGORY_PATHS[ADJUSTMENTS]!)
  const debtsPaidCategory = categoryOf(KEYED_CATEGORY_PATHS[DEBTS_PAID]!)
  const debtsReceivedCategory = categoryOf(
    KEYED_CATEGORY_PATHS[DEBTS_RECEIVED]!,
  )

  const accountIds = new Map<string, string>()
  for (const [id, account] of ofType(documents, 'account')) {
    const copy = sourceIds.id(id)
    accountIds.set(id, copy)
    const created = moment(account.createdAt) ?? now
    const name = text(account.name) ?? 'Account'
    push('accounts', {
      id: copy,
      walletId,
      name,
      color: hexColor(account.color) ?? nameColor(name),
      currency: currencyOf(account.currency, currency),
      created,
    })
    // wallet-spa shows the start balance plus every record, whatever its date
    const startBalance = amount(account.startBalance)
    if (startBalance !== 0) {
      push('records', {
        id: sourceIds.id(`opening:${id}`),
        accountId: copy,
        categoryId: adjustmentsCategory,
        debtId: null,
        transferId: null,
        plannedId: null,
        value: toMoney(startBalance),
        payee: null,
        description: null,
        datetime: moment(account.startBalanceDate) ?? created,
        created,
      })
    }
  }

  const labelIds = new Map<string, string>()
  const outsideTransferLabels = new Set<string>()
  for (const [id, label] of ofType(documents, 'label')) {
    // the transfers category carries the meaning of this label, so we drop it
    if (label.name === OUTSIDE_TRANSFER_LABEL) {
      outsideTransferLabels.add(id)
      continue
    }
    const copy = sourceIds.id(id)
    labelIds.set(id, copy)
    const name = text(label.name) ?? 'Label'
    push('labels', {
      id: copy,
      walletId,
      name,
      color: hexColor(label.color) ?? nameColor(name),
      created: moment(label.createdAt) ?? now,
    })
  }

  for (const row of defaultCategoryRows(wallet)) {
    push('categories', row)
  }
  // wallet-spa seeded the same category template as our personal one, so we map each category to the default at its path
  const categories = documents.get('category') ?? new Map<string, Fields>()
  const pathOf = (id: string): string | null => {
    const names: string[] = []
    let current = categories.get(id)
    // the depth guards against a cycle of parents
    while (current && names.length <= CATEGORY_PATHS.personal.length) {
      names.unshift(String(current.name))
      current = categories.get(String(current.categoryId))
    }
    return names.length > 0 ? names.join('/') : null
  }
  const categoryPaths = new Map<string, string>()
  for (const id of categories.keys()) {
    const path = pathOf(id)
    categoryPaths.set(
      id,
      path && CATEGORY_PATHS.personal.includes(path) ? path : FALLBACK_PATH,
    )
  }
  const mappedCategory = (id: unknown) =>
    categoryOf(categoryPaths.get(String(id)) ?? FALLBACK_PATH)
  // an outside transfer keeps its sign. A negative value leaves the wallet, a positive one enters it
  const isOutsideTransfer = (document: Fields) =>
    ids(document.labelIds).some((id) => outsideTransferLabels.has(id))

  const debtIds = new Map<string, string>()
  for (const [id, debt] of ofType(documents, 'debt')) {
    const copy = sourceIds.id(id)
    debtIds.set(id, copy)
    // we drop the wallet-spa balance, because a debt's balance is the sum of its records
    push('debts', {
      id: copy,
      walletId,
      payee: text(debt.payee) ?? 'Debt',
      description: text(debt.description),
      closed: debt.closed === true,
      created: moment(debt.createdAt) ?? now,
    })
  }

  const records = documents.get('record') ?? new Map<string, Fields>()
  const spaPlanned = documents.get('planned') ?? new Map<string, Fields>()

  // find the other half of a transfer. wallet-spa's own import stored the first half's id in the second half's plannedId
  const counterpartOf = (record: Fields): string | null => {
    for (const reference of [record.transferId, record.plannedId]) {
      if (typeof reference === 'string' && records.has(reference)) {
        return reference
      }
    }
    return null
  }
  // a transfer whose other half is missing still has a transferId
  const isTransfer = (record: Fields) =>
    typeof record.transferId === 'string' || counterpartOf(record) !== null

  // records of each planned payment, by wallet-spa planned id
  const plannedRecords = new Map<string, { id: string; datetime: Date }[]>()
  for (const [id, record] of records) {
    const plannedId = String(record.plannedId)
    const datetime = moment(record.datetime)
    if (spaPlanned.has(plannedId) && datetime) {
      let list = plannedRecords.get(plannedId)
      if (!list) {
        list = []
        plannedRecords.set(plannedId, list)
      }
      list.push({ id, datetime })
    }
  }

  // the record ids derived from the occurrence they validated, by wallet-spa record id
  const occurrenceRecordIds = new Map<string, string>()
  const plannedIds = new Map<string, string>()
  for (const [id, planned] of spaPlanned) {
    const accountId = accountIds.get(String(planned.accountId))
    const startDate = moment(planned.startDate)
    if (!accountId || !startDate) {
      continue
    }
    const copy = sourceIds.id(id)
    const idKey = sourceIds.idKey(id)
    plannedIds.set(id, copy)
    // wallet-spa lost the sign of planned payments. the latest record says best which way the money goes
    const linked = plannedRecords.get(id) ?? []
    const latest = linked.reduce<{ id: string; datetime: Date } | null>(
      (last, record) =>
        !last || record.datetime > last.datetime ? record : last,
      null,
    )
    const income = latest
      ? amount(records.get(latest.id)!.value) > 0
      : (categoryPaths.get(String(planned.categoryId)) ?? '').split('/')[0] ===
        'Income'
    const magnitude = Math.abs(amount(planned.value))
    // wallet-spa computed occurrences in the browser's time zone. its only user imports from that same zone
    const timezone = deviceZone()
    const rule = text(planned.recurrenceRule)
    const recurrenceRule = rule && normaliseRule(rule, startDate, timezone)
    push('planned', {
      id: copy,
      accountId,
      toAccountId: null,
      categoryId: isOutsideTransfer(planned)
        ? transfersCategory
        : mappedCategory(planned.categoryId),
      debtId: null,
      value: toMoney(income ? magnitude : -magnitude),
      payee: text(planned.payee),
      description: text(planned.name) ?? text(planned.description),
      startDate,
      recurrenceRule,
      timezone,
      autoValidate: false,
      idKey,
      created: moment(planned.createdAt) ?? now,
    })
    for (const label of ids(planned.labelIds)) {
      const labelId = labelIds.get(label)
      if (labelId) {
        push('planned_labels', {
          id: sourceIds.id(`${id}:${label}`),
          plannedId: copy,
          labelId,
        })
      }
    }

    // an entry off the schedule would get an id the app never computes
    const entries = Array.isArray(planned.entries)
      ? (planned.entries as Fields[])
      : []
    const dates = entries
      .map((entry) => moment(entry.plannedDate))
      .filter((date) => date !== null)
    const last = Math.max(0, ...dates.map((date) => date.getTime()))
    const schedule = new Set(
      occurrencesBetween(
        startDate,
        recurrenceRule,
        startDate,
        new Date(last + 1),
        timezone,
      ).map((date) => date.getTime()),
    )
    const validated: Date[] = []
    for (const entry of entries) {
      const date = moment(entry.plannedDate)
      if (!date || !schedule.has(date.getTime())) {
        continue
      }
      if (entry.dismissed === true) {
        push('planned_entries', {
          id: occurrenceId(idKey, date, 'entry'),
          plannedId: copy,
          plannedDate: date,
        })
      } else if (entry.approved === true) {
        validated.push(date)
      }
    }
    for (const [record, date] of nearestPairs(validated, linked)) {
      occurrenceRecordIds.set(record, occurrenceId(idKey, date, 'records'))
    }
  }

  const recordIds = new Map<string, string>()
  for (const [id, record] of records) {
    if (accountIds.has(String(record.accountId))) {
      recordIds.set(id, occurrenceRecordIds.get(id) ?? sourceIds.id(id))
    }
  }

  // a record pairs only once. a second record pointing at the same half becomes an outside transfer
  const partners = new Map<string, string>()
  for (const [id, record] of records) {
    const counterpart = counterpartOf(record)
    if (
      counterpart &&
      recordIds.has(id) &&
      recordIds.has(counterpart) &&
      !partners.has(id) &&
      !partners.has(counterpart)
    ) {
      partners.set(id, counterpart)
      partners.set(counterpart, id)
    }
  }

  let recordCount = 0
  for (const [id, record] of records) {
    const copy = recordIds.get(id)
    const datetime = moment(record.datetime)
    if (!copy || !datetime) {
      continue
    }
    const value = amount(record.value)
    const debtId = debtIds.get(String(record.debtId)) ?? null
    const partner = partners.get(id)
    let categoryId = mappedCategory(record.categoryId)
    if (isTransfer(record) || isOutsideTransfer(record)) {
      categoryId = transfersCategory
    } else if (debtId) {
      // the category `debtCategory` picks
      categoryId = value < 0 ? debtsPaidCategory : debtsReceivedCategory
    }
    push('records', {
      id: copy,
      accountId: accountIds.get(String(record.accountId))!,
      categoryId,
      debtId,
      transferId: partner ? recordIds.get(partner)! : null,
      plannedId: plannedIds.get(String(record.plannedId)) ?? null,
      value: toMoney(value),
      payee: text(record.payee),
      description: text(record.description),
      datetime,
      created: moment(record.createdAt) ?? now,
    })
    recordCount += 1
    for (const label of ids(record.labelIds)) {
      const labelId = labelIds.get(label)
      if (labelId) {
        push('record_labels', {
          id: sourceIds.id(`${id}:${label}`),
          recordId: copy,
          labelId,
        })
      }
    }
  }

  const contents = new Map<ClientSyncTable, Row[]>()
  for (const [name, list] of Object.entries(rows)) {
    contents.set(syncTables[name as SyncTableName], list)
  }
  return { contents, recordCount }
}

export const walletSpaFormat: ImportFormat = {
  name: 'wallet-spa',
  label: 'wallet-spa',
  unlisted: true,

  detect(source: ImportSource): ImportDetection | null {
    const documents = readDocuments(source.json)
    if (!documents) {
      return null
    }
    const wallets = ofType(documents, 'wallet')
    // build once with a fake wallet, so the count matches what the import writes
    const counted = buildWalletSpa(
      documents,
      { id: crypto.randomUUID(), idKey: newIdKey() },
      DEFAULT_CURRENCY,
    )
    return {
      formatName: 'wallet-spa',
      formatVersion: null,
      recordCount: counted.recordCount,
      // a database with several wallets is imported as one
      wallet: {
        name: wallets.length === 1 ? text(wallets[0]![1].name) : null,
        currency: null,
        rate: null,
        decimals: null,
      },
      // an account without a currency got the fake wallet's currency, so that currency can be listed here
      currencies: accountCurrencies(counted.contents),
      template: 'personal',
      build: (wallet, currency, ids) =>
        buildWalletSpa(documents, wallet, currency, ids).contents,
    }
  },
}
