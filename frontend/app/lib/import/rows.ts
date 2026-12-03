import { getTableColumns } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import { contentRows, type ClientSyncTable, type Row } from '~/sync/registry'
import { fromBase64, hexColor, nameColor, toBase64 } from '~/utils'
import { isUuid } from '~/lib/shared'
import { NEW_CATEGORY_COLOR } from '../categories'
import { standardDecimals } from '../currencies'
import { moneyDecimals, type Money } from '../money'
import { ImportError } from './types'

// set by the triggers on every write, so files don't carry them
const STAMPED_KEYS = ['opTime', 'deleted']

/**
 * Column of the wallet a row belongs to. Left out of the rows of a file
 */
// every row belongs to the wallet of the envelope, so repeating its id would only make the file bigger
const WALLET_KEY = 'walletId'

/**
 * Get the currencies of the accounts among `contents`, sorted
 */
export function accountCurrencies(
  contents: Map<ClientSyncTable, Row[]>,
): string[] {
  const currencies = contentRows(contents, 'accounts').map(
    (account) => account.currency,
  )
  return [
    ...new Set(
      currencies.filter((currency): currency is string => Boolean(currency)),
    ),
  ].sort()
}

/**
 * Give the accounts among `contents` the decimals of their currency, shared like `shareCurrency` does
 *
 * The main currency takes the wallet's decimals. Any other currency keeps the decimals a file gave one of its accounts, or shows every decimal its records have
 */
export function shareDecimals(
  contents: Map<ClientSyncTable, Row[]>,
  main: { currency: string; decimals: number },
) {
  const accounts = contentRows(contents, 'accounts')
  const currencyOf = new Map(
    accounts.map((account) => [account.id, account.currency as string]),
  )
  const decimals = new Map([[main.currency, main.decimals]])
  for (const account of accounts) {
    if (
      typeof account.decimals === 'number' &&
      !decimals.has(account.currency as string)
    ) {
      decimals.set(account.currency as string, account.decimals)
    }
  }
  const needed = new Map<string, number>()
  for (const record of contentRows(contents, 'records')) {
    const currency = currencyOf.get(record.accountId as string)
    if (currency !== undefined && !decimals.has(currency)) {
      needed.set(
        currency,
        Math.max(
          needed.get(currency) ?? standardDecimals(currency),
          moneyDecimals(record.value as Money),
        ),
      )
    }
  }
  for (const account of accounts) {
    const currency = account.currency as string
    account.decimals =
      decimals.get(currency) ??
      needed.get(currency) ??
      standardDecimals(currency)
  }
}

/**
 * Returns true if a file carries `key`, instead of the database or the envelope
 */
function fileCarries(key: string): boolean {
  return key !== WALLET_KEY && !STAMPED_KEYS.includes(key)
}

/**
 * Get the keys a row of a file must have
 */
function neededKeys(table: ClientSyncTable): string[] {
  return table.requiredKeys.filter(fileCarries)
}

/**
 * Convert a row to its form in an export file. Dates become ISO strings and binary becomes base64
 *
 * Uses the table's columns, so a new column is exported automatically
 */
export function serializeRow(
  table: ClientSyncTable,
  row: Row,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of table.keys) {
    if (!fileCarries(key)) {
      continue
    }
    const value = row[key]
    if (value === undefined || value === null) {
      continue
    }
    if (value instanceof Date) {
      out[key] = value.toISOString()
    } else if (table.binaryKeys.has(key)) {
      out[key] = toBase64(value as Uint8Array)
    } else {
      out[key] = value
    }
  }
  return out
}

function parseValue(
  table: ClientSyncTable,
  key: string,
  column: PgColumn,
  value: unknown,
): unknown {
  const refuse = (): never => {
    throw new ImportError(
      'malformed',
      `${table.name}.${key} is not a ${column.getSQLType()}: ${JSON.stringify(value)}`,
    )
  }
  if (column.dataType === 'date') {
    if (typeof value !== 'string') {
      refuse()
    }
    const date = new Date(value as string)
    return Number.isNaN(date.getTime()) ? refuse() : date
  }
  if (table.binaryKeys.has(key)) {
    return typeof value === 'string' ? fromBase64(value) : refuse()
  }
  if (column.dataType === 'boolean') {
    return typeof value === 'boolean' ? value : refuse()
  }
  if (column.dataType === 'number') {
    return typeof value === 'number' ? value : refuse()
  }
  if (typeof value !== 'string') {
    refuse()
  }
  // a reference that isn't a uuid would point at nothing
  if (column.getSQLType() === 'uuid' && !isUuid(value as string)) {
    refuse()
  }
  return value
}

/**
 * Convert a row of an export file to its form in the local database
 *
 * A missing key stays missing, so the column takes its default. An unknown key is refused, so we never silently drop data
 *
 * @param walletId Set on every row, because the file only has it in the envelope
 */
export function parseRow(
  table: ClientSyncTable,
  raw: unknown,
  walletId: string,
): Row {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ImportError(
      'malformed',
      `${table.name} holds something that is not a row`,
    )
  }
  const source = raw as Row
  const columns = getTableColumns(table.table) as Record<string, PgColumn>
  const needed = neededKeys(table)
  const row: Row = {}
  for (const key of Object.keys(source)) {
    if (!table.keys.includes(key) || !fileCarries(key)) {
      throw new ImportError(
        'malformed',
        `${table.name} holds a value this version does not store: ${key}`,
      )
    }
  }
  for (const key of table.keys) {
    if (!fileCarries(key)) {
      continue
    }
    const value = source[key]
    if (value === undefined || value === null) {
      if (needed.includes(key)) {
        throw new ImportError('malformed', `${table.name}.${key} is missing`)
      }
      continue
    }
    row[key] = parseValue(table, key, columns[key]!, value)
  }
  if (table.keys.includes(WALLET_KEY)) {
    row[WALLET_KEY] = walletId
  }
  // a colour we can't draw falls back to the colour of a new row
  if ('color' in row) {
    row.color =
      hexColor(row.color) ??
      (table.name === 'categories'
        ? NEW_CATEGORY_COLOR
        : nameColor(row.name as string))
  }
  return row
}
