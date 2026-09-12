import { Buffer } from 'buffer'
import { getDomainKey, getOwnSealingKey } from '../lib/crypto/keyStore'
import { CURRENT_AEAD_SUITE, aeadSuites } from '../lib/crypto/primitives'
import { resolveSuite } from '../lib/crypto/registry'
import type { ClientSyncTable, Row } from './registry'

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
 * `ad` of docs/security-whitepaper.md Section 6.3: every plaintext column of the row, in the order the whitepaper lists them, so the server cannot alter one without `payload` failing to open
 */
function associatedData(table: ClientSyncTable, wire: Row): Uint8Array {
  const fields: Row = { id: wire.id }
  for (const key of table.plaintext!) {
    fields[key] = wire[key] ?? null
  }
  fields.cipherSuite = wire.cipherSuite
  fields.opTime = wire.opTime
  fields.deleted = wire.deleted
  return Buffer.from(JSON.stringify(fields))
}

/**
 * The key `table`'s rows are sealed under: the wallet's domain key, or, for `known_user`, the current user's own key (docs/security-whitepaper.md, Sections 6.1 and 7.3)
 *
 * @param walletId The connection's domain, for a table reached through a wallet. Not needed for `wallet` itself, whose own id names the wallet it belongs to
 * @throws If the key isn't in `../lib/crypto/keyStore` yet
 */
function sealingKey(table: ClientSyncTable, wire: Row, walletId?: string) {
  if (!table.wallet) {
    const key = getOwnSealingKey()
    if (!key) {
      throw new Error(`No sealing key to seal ${table.name}`)
    }
    return key
  }
  const id = table.scope === 'user' ? (wire.id as string) : walletId
  const key = id ? getDomainKey(id) : undefined
  if (!key) {
    throw new Error(`No domain key for wallet ${id ?? '(unknown)'}`)
  }
  return key
}

/**
 * The server's form of a local row: its plaintext columns as they are, every other one sealed into `payload`
 *
 * @param walletId The connection uploading it, for a table reached through a wallet
 */
export async function encode(
  table: ClientSyncTable,
  row: Row,
  walletId?: string,
): Promise<Row> {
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
  wire.cipherSuite = CURRENT_AEAD_SUITE

  const key = sealingKey(table, wire, walletId)
  const ad = associatedData(table, wire)
  const aead = resolveSuite(aeadSuites, CURRENT_AEAD_SUITE, 'AEAD')
  const ciphertext = aead.encrypt(key, Buffer.from(JSON.stringify(sealed)), ad)
  wire.payload = Buffer.from(ciphertext).toString('base64')
  return wire
}

/**
 * A local row from the server's form, keeping only the columns the local table has
 *
 * @param walletId The connection it arrived on, for a table reached through a wallet
 * @throws Error when the row can't be read, such as an unsupported or removed cipher suite, a failed seal, or a missing column
 */
export async function decode(
  table: ClientSyncTable,
  wire: Row,
  walletId?: string,
): Promise<Row> {
  let flat = wire
  if (table.plaintext) {
    const aead = resolveSuite(aeadSuites, wire.cipherSuite as string, 'AEAD')
    const key = sealingKey(table, wire, walletId)
    const ad = associatedData(table, wire)
    const ciphertext = Buffer.from(wire.payload as string, 'base64')
    const sealed = JSON.parse(
      Buffer.from(aead.decrypt(key, ciphertext, ad)).toString(),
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
