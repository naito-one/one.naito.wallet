import { Buffer } from 'buffer'
import { getTableColumns } from 'drizzle-orm'
import type { SyncUndecoded } from '../db/schema'
import type { sync } from '../lib/client'
import { CURRENT_AEAD_SUITE, aeadSuites } from '../lib/crypto/primitives'
import { resolveSuite } from '../lib/crypto/registry'
import { getDomainKey, getKnownUserKey, hasRotatingKey } from '../lib/keyring'
import { fromBase64, toBase64 } from '../utils'
import type { ClientSyncTable, Row } from './registry'

// the wire is JSON, so dates travel as ISO strings and binary as base64
function toJson(row: Row): Row {
  const json: Row = {}
  for (const [key, value] of Object.entries(row)) {
    if (value instanceof Date) {
      json[key] = value.toJSON()
    } else if (value instanceof Uint8Array) {
      json[key] = toBase64(value)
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
    return fromBase64(value as string)
  }
  return value
}

/**
 * Get the `ad` of a row: its table and plaintext columns (docs/security-whitepaper.md, Section 6.3)
 *
 * The server can't change a plaintext column or move the row to another table without `payload` failing to open
 */
function associatedData(table: ClientSyncTable, wire: Row): Uint8Array {
  const fields: Row = { table: table.sqlName, id: wire.id }
  for (const key of table.plaintext!) {
    fields[key] = wire[key] ?? null
  }
  fields.cipherSuite = wire.cipherSuite
  fields.opTime = wire.opTime
  fields.deleted = wire.deleted
  return Buffer.from(JSON.stringify(fields))
}

/**
 * Get the wallet whose domain key seals `row` of the wallet table `table`
 *
 * @param walletId Wallet of the connection. Not needed for `wallets`, which uses the row's id
 */
function sealingWallet(
  table: ClientSyncTable,
  row: Row,
  walletId?: string,
): string | undefined {
  return table.domainType === 'user' ? (row.id as string) : walletId
}

/**
 * Get the rows among `rows` we seal under the new key of a rotation this device runs, per wallet
 */
function rotationClaims(
  table: ClientSyncTable,
  rows: Row[],
  walletId?: string,
): sync.RotationClaim[] {
  if (!table.wallet || !table.plaintext) {
    return []
  }
  const claims = new Map<string, string[]>()
  for (const row of rows) {
    const sealing = sealingWallet(table, row, walletId)
    if (sealing !== undefined && hasRotatingKey(sealing)) {
      claims.set(sealing, [...(claims.get(sealing) ?? []), row.id as string])
    }
  }
  return [...claims].map(([walletId, ids]) => ({ walletId, ids }))
}

/**
 * Get the key sealing the rows of `table` (docs/security-whitepaper.md, Sections 6.1 and 7.3)
 *
 * That is the wallet's domain key, or the user's known-user key for a table outside wallets
 *
 * @param walletId Wallet of the connection. Not needed for `wallets`, which uses the row's id
 * @throws Error if the session doesn't hold the key yet
 */
function sealingKey(table: ClientSyncTable, wire: Row, walletId?: string) {
  if (!table.wallet) {
    const key = getKnownUserKey()
    if (!key) {
      throw new Error(`No known-user key to seal ${table.name}`)
    }
    return key
  }
  const id = sealingWallet(table, wire, walletId)
  const key = id ? getDomainKey(id) : undefined
  if (!key) {
    throw new Error(`No domain key for wallet ${id ?? '(unknown)'}`)
  }
  return key
}

/**
 * Convert a local row to the server's form. Plaintext columns are kept, the others are sealed into `payload`
 *
 * @param walletId Wallet of the connection uploading the row
 * @param sealWith Key to use instead of the table's default key
 */
export async function encode(
  table: ClientSyncTable,
  row: Row,
  walletId?: string,
  sealWith?: Uint8Array,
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
  wire.cipherSuite = CURRENT_AEAD_SUITE.cipherSuite

  const key = sealWith ?? sealingKey(table, wire, walletId)
  const ad = associatedData(table, wire)
  const ciphertext = CURRENT_AEAD_SUITE.SymEnc(
    key,
    Buffer.from(JSON.stringify(sealed)),
    ad,
  )
  wire.payload = toBase64(ciphertext)
  return wire
}

/**
 * Convert local rows to the server's form for an upload, and list the ones sealed under the new key of a rotation this device runs
 *
 * The server stores such a row only while the session holds the rotation lock of its wallet (docs/security-whitepaper.md, Section 8.3). We list them and seal them in the same tick, so a key installed in between can't make the list wrong
 *
 * @param walletId Wallet of the connection uploading the rows
 */
export async function seal(
  table: ClientSyncTable,
  rows: Row[],
  walletId?: string,
): Promise<{ wire: Row[]; rotating: sync.RotationClaim[] }> {
  const rotating = rotationClaims(table, rows, walletId)
  const wire = await Promise.all(
    rows.map((row) => encode(table, row, walletId)),
  )
  return { wire, rotating }
}

/**
 * Convert a row from the server's form to a local row. Columns the local table doesn't have are dropped
 *
 * @param walletId Wallet of the connection the row arrived on
 * @throws Error if the cipher suite is unsupported, the payload fails to open, or a column is missing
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
    const ciphertext = fromBase64(wire.payload as string)
    const sealed = JSON.parse(
      Buffer.from(aead.SymDec(key, ciphertext, ad)).toString(),
    )
    // plaintext columns come from the wire only if `ad` covers them, so the server can't override a sealed value
    flat = { ...sealed }
    for (const key of ['id', 'opTime', 'deleted', ...table.plaintext]) {
      // `ad` bound a missing column as null, so the payload can't supply it
      flat[key] = wire[key] ?? null
    }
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

/**
 * Placeholder for a required sealed column of a deleted row, by Drizzle column type
 */
const PLACEHOLDERS: { [columnType: string]: unknown } = {
  PgUUID: '00000000-0000-0000-0000-000000000000',
  PgText: '',
  PgNumeric: '0',
  PgInteger: 0,
  PgBoolean: false,
  PgTimestamp: new Date(0),
}

/**
 * Build a deleted row to replace a received row we can't open (docs/security-whitepaper.md, Section 8.3)
 *
 * We keep the plaintext columns of `wire`, so the row stays in its wallet, and fill every required sealed column with a placeholder, so a holder of the key can open it
 *
 * @throws Error if a required column has a type without a placeholder
 */
export function tombstone(table: ClientSyncTable, wire: Row): Row {
  const columns = getTableColumns(table.table)
  const row: Row = {}
  for (const key of table.requiredKeys) {
    const { columnType } = columns[key]!
    if (!(columnType in PLACEHOLDERS)) {
      throw new Error(`No placeholder for ${table.name}.${key} (${columnType})`)
    }
    row[key] = PLACEHOLDERS[columnType]
  }
  for (const key of ['id', 'opTime', ...(table.plaintext ?? [])]) {
    row[key] = fromJson(table, key, wire[key])
  }
  row.deleted = true
  return row
}

/**
 * Decode received rows. Rows that fail to open are returned separately, to retry later
 *
 * @param domain Domain the rows were delivered for. Stored with the unopened rows
 */
export async function decodeAll(
  table: ClientSyncTable,
  wire: Row[],
  domain: string,
): Promise<{ rows: Row[]; undecoded: SyncUndecoded[] }> {
  const rows: Row[] = []
  const undecoded: SyncUndecoded[] = []
  for (const row of wire) {
    try {
      rows.push(await decode(table, row, domain))
    } catch (err) {
      const opTime = new Date(row.opTime as string)
      // without an id and an opTime, we can't tell which version is newer
      if (typeof row.id !== 'string' || isNaN(opTime.valueOf())) {
        console.error(`Skipping malformed ${table.name} row`, err)
        continue
      }
      console.warn(
        `Keeping ${table.name} row ${row.id} until it can be opened`,
        err,
      )
      undecoded.push({
        table: table.name,
        rowId: row.id,
        domain,
        opTime,
        wire: row,
      })
    }
  }
  return { rows, undecoded }
}
