import { Buffer } from 'buffer'
import type { SyncUndecoded } from '../db/schema'
import { CURRENT_AEAD_SUITE, aeadSuites } from '../lib/crypto/primitives'
import { resolveSuite } from '../lib/crypto/registry'
import { getDomainKey, getKnownUserKey } from '../lib/session'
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
 * `ad` of docs/security-whitepaper.md Section 6.3: the table and every plaintext column of the row, in the order the whitepaper lists them, so the server cannot alter one, or serve the row as another table's, without `payload` failing to open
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
 * The key `table`'s rows are sealed under: the wallet's domain key, or, for `known_users`, the current user's known-user key (docs/security-whitepaper.md, Sections 6.1 and 7.3)
 *
 * @param walletId The connection's domain, for a table reached through a wallet. Not needed for `wallets` itself, whose own id names the wallet it belongs to
 * @throws If `../lib/session` doesn't hold the key yet
 */
function sealingKey(table: ClientSyncTable, wire: Row, walletId?: string) {
  if (!table.wallet) {
    const key = getKnownUserKey()
    if (!key) {
      throw new Error(`No known-user key to seal ${table.name}`)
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
 * @param sealWith A key to seal under in place of the default key resolved based on the table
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
    const ciphertext = fromBase64(wire.payload as string)
    const sealed = JSON.parse(
      Buffer.from(aead.SymDec(key, ciphertext, ad)).toString(),
    )
    // only what `ad` covers comes from the wire, so a value the server adds beside the payload can't override a sealed one
    flat = { ...sealed }
    for (const key of ['id', 'opTime', 'deleted', ...table.plaintext]) {
      // `ad` bound a missing one as null, so the payload can't supply it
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
 * Rows a stream or a fetch delivered, split into those `decode` opens and those it can't open yet
 *
 * @param domain The domain the rows were delivered for, kept with a row that can't be opened so it can be opened again later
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
      // without an id and an opTime a row can't be kept, since nothing could tell which version is newer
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
