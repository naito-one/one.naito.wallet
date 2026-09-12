import { Buffer } from 'buffer'
import type { ClientSyncTable, Row } from './registry'

/**
 * Names a `payload` that is only serialised: the sealed columns as JSON, readable by the server
 *
 * TODO: Phase 3, seal under the domain key with the plaintext columns as associated data (docs/security-whitepaper.md, Section 6.3), and stop accepting this method once every stored row is sealed
 */
export const UNSEALED = 'unsealed'

// the wire is JSON, so dates travel as ISO strings and binary as base64
function toJson(row: Row): Row {
  const json: Row = {}
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      json[key] = value.toJSON()
    } else if (value instanceof Uint8Array) {
      json[key] = Buffer.from(value).toString('base64')
    } else {
      json[key] = value
    }
  }
  return json
}

function fromJson(table: ClientSyncTable, key: string, value: unknown) {
  if (value === null || value === undefined) {
    return value
  }
  if (table.dateKeys.has(key)) {
    return new Date(value as string)
  }
  if (table.binaryKeys.has(key)) {
    // a copy, since the schema's bytea is a plain Uint8Array
    return new Uint8Array(Buffer.from(value as string, 'base64'))
  }
  return value
}

/**
 * The server's form of a local row: its plaintext columns as they are, every other one sealed into `payload`
 */
export async function encode(table: ClientSyncTable, row: Row): Promise<Row> {
  const json = toJson(row)
  if (!table.plaintext) {
    return json
  }

  const plaintext = new Set(['id', 'opTime', 'deleted', ...table.plaintext])
  const wire: Row = {}
  const sealed: Row = {}
  for (const [key, value] of Object.entries(json)) {
    if (plaintext.has(key)) {
      wire[key] = value
    } else {
      sealed[key] = value
    }
  }
  wire.payload = Buffer.from(JSON.stringify(sealed)).toString('base64')
  wire.method = UNSEALED
  return wire
}

/**
 * A local row from the server's form, keeping only the columns the local table has
 *
 * @throws Error when the row can't be read, such as an unknown method or a missing column
 */
export async function decode(table: ClientSyncTable, wire: Row): Promise<Row> {
  let flat = wire
  if (table.plaintext) {
    if (wire.method !== UNSEALED) {
      throw new Error(`Unknown method "${wire.method}"`)
    }
    const sealed = JSON.parse(
      Buffer.from(wire.payload as string, 'base64').toString(),
    )
    flat = { ...sealed, ...wire }
  }

  const row: Row = {}
  for (const key of table.keys) {
    if (key in flat) {
      row[key] = fromJson(table, key, flat[key])
    }
  }

  const missing = table.requiredKeys.filter(
    (key) => row[key] === undefined || row[key] === null,
  )
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(', ')}`)
  }
  return row
}
