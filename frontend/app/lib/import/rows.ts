import { getTableColumns } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import type { ClientSyncTable, Row } from '~/sync/registry'
import { fromBase64, isUuid, toBase64 } from '~/utils'
import { ImportError } from './types'

// the triggers stamp these on every write, so an exported row carries neither and a file leaving them out is not missing anything
const STAMPED_KEYS = ['opTime', 'deleted']

/**
 * The column naming the wallet a row belongs to, which an export leaves out: every row of a file belongs to the one wallet the envelope names, so writing its id thousands of times over would only make the file bigger
 */
const WALLET_KEY = 'walletId'

/**
 * Whether a file carries `key` itself, as against the database or the import answering for it
 */
function fileCarries(key: string): boolean {
  return key !== WALLET_KEY && !STAMPED_KEYS.includes(key)
}

/**
 * The keys a row has to carry to be read back, which is every column it cannot be stored without and the file answers for
 */
function neededKeys(table: ClientSyncTable): string[] {
  return table.requiredKeys.filter(fileCarries)
}

/**
 * One row as the export file holds it: the columns the database and the envelope answer for left out, dates as ISO strings and binary as base64
 *
 * Read off the table's columns rather than written out per table, so a column added to the schema is exported without this being touched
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
  // a reference that is not an identifier would be stored as a row nothing can ever reach
  if (column.getSQLType() === 'uuid' && !isUuid(value as string)) {
    refuse()
  }
  return value
}

/**
 * One row of an export file as the local database stores it
 *
 * A key the file leaves out is left out rather than stored as null, so a column with a default takes it. A key this version does not know is refused rather than dropped, since a file holding more than we store is a file of another shape and losing part of it silently is worse than refusing it
 *
 * @param walletId The wallet the file was taken from, which every row is pointed at, since the file names it once in its envelope rather than on every row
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
  return row
}
