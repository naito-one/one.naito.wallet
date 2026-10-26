import { Buffer } from 'buffer'
import { getTableColumns } from 'drizzle-orm'
import type { SyncUndecoded } from '../db/schema'
import {
  CURRENT_AEAD_SUITE,
  aeadSuites,
  type AeadSuite,
} from '../lib/crypto/primitives'
import { resolveSuite } from '../lib/crypto/registry'
import { getKnownUserKey, getOpeningKeys, hasRotatingKey } from '../lib/keyring'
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
 * Get the keys a row of `table` may be sealed under. We seal under the first one (docs/security-whitepaper.md, Sections 6.1, 7.3 and 8.3)
 *
 * For a wallet table, that is the wallet's domain key, and also its new key while this device rotates the wallet. For any other table, it is the user's known-user key
 *
 * @param walletId Wallet of the connection. Not needed for `wallets`, which uses the row's id
 * @throws Error if the session doesn't hold the key yet
 */
function sealingKeys(
  table: ClientSyncTable,
  wire: Row,
  walletId?: string,
): Uint8Array[] {
  if (!table.wallet) {
    const key = getKnownUserKey()
    if (!key) {
      throw new Error(`No known-user key to seal ${table.name}`)
    }
    return [key]
  }
  const id = sealingWallet(table, wire, walletId)
  const keys = id ? getOpeningKeys(id) : []
  if (keys.length === 0) {
    throw new Error(`No domain key for wallet ${id ?? '(unknown)'}`)
  }
  return keys
}

/**
 * Open `ciphertext` under the first of `keys` that opens it
 *
 * @throws The error of the first key, if none opens it
 */
function openUnderAny(
  aead: AeadSuite,
  keys: Uint8Array[],
  ciphertext: Uint8Array,
  ad: Uint8Array,
): Uint8Array {
  let error: unknown
  for (const key of keys) {
    try {
      return aead.SymDec(key, ciphertext, ad)
    } catch (err) {
      error ??= err
    }
  }
  throw error
}

/**
 * Returns true if a deleted row of `table` keeps its sealed values
 *
 * Only known-users entries do, because `latestPeers` reads the `userId` and `version` of a deleted entry to tell a deleted peer from a replayed older entry. The list is never shared
 */
function keepsDeletedValues(table: ClientSyncTable): boolean {
  return table.name === 'known_users'
}

/**
 * Convert a local row to the server's form. Plaintext columns are kept, the others are sealed into `payload`
 *
 * A deleted row seals nothing, so the server never holds what the user deleted. Only identifiers, references and sync columns remain. Last-write-wins needs them to refuse a stale edit of the row
 *
 * A row sealed under the new key of a rotation this device runs carries `rotating`. The server stores it only while the session holds the rotation lock of its wallet (docs/security-whitepaper.md, Section 8.3)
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
    } else if (!row.deleted || keepsDeletedValues(table)) {
      sealed[key] = value
    }
  }
  wire.cipherSuite = CURRENT_AEAD_SUITE.cipherSuite

  const key = sealWith ?? sealingKeys(table, wire, walletId)[0]!
  const ad = associatedData(table, wire)
  const ciphertext = CURRENT_AEAD_SUITE.SymEnc(
    key,
    Buffer.from(JSON.stringify(sealed)),
    ad,
  )
  wire.payload = toBase64(ciphertext)
  // only the server reads `rotating`, so it stays out of `ad`
  // nothing was awaited since `sealingKeys` picked the key, so a key installed meanwhile can't change the answer
  const sealing = table.wallet
    ? sealingWallet(table, wire, walletId)
    : undefined
  if (!sealWith && sealing !== undefined && hasRotatingKey(sealing)) {
    wire.rotating = true
  }
  return wire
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
    const ad = associatedData(table, wire)
    const ciphertext = fromBase64(wire.payload as string)
    const sealed = JSON.parse(
      Buffer.from(
        openUnderAny(aead, sealingKeys(table, wire, walletId), ciphertext, ad),
      ).toString(),
    )
    // whatever another client sealed, so every device holds the same deleted row
    if (wire.deleted && !keepsDeletedValues(table)) {
      return tombstone(table, wire)
    }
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
  // every custom column of the local schema is `bytea`
  PgCustomColumn: new Uint8Array(),
}

/**
 * Build a deleted row from the plaintext columns of `wire`, for a deleted row we received or a received row we can't open (docs/security-whitepaper.md, Section 8.3)
 *
 * Every required sealed column gets a placeholder. The plaintext columns keep the row in its wallet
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
