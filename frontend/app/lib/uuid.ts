import { PRF, PRG } from './crypto/primitives'

/**
 * Draw the `idKey` of a new wallet or planned payment
 */
export function newIdKey(): Uint8Array {
  return PRG(32)
}

/**
 * Get a version 8 UUID (RFC 9562, Section 5.8) derived from `name` under `key` (docs/security-whitepaper.md, Section 6.2)
 *
 * The same key and name always give the same id, so two devices create the same rows without talking. Without the key, the server can't tell which name an id stands for
 *
 * @param key `idKey` of the wallet or planned payment the row derives from
 */
export function derivedId(key: Uint8Array, name: string): string {
  const bytes = PRF(key, new TextEncoder().encode(name)).subarray(0, 16)

  // version 8 in the high nibble of byte 6, and the RFC 9562 variant in the top two bits of byte 8
  bytes[6] = (bytes[6]! & 0x0f) | 0x80
  bytes[8] = (bytes[8]! & 0x3f) | 0x80

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-')
}
