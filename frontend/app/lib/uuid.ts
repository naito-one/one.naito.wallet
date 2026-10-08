import { sha1 } from '@noble/hashes/legacy.js'

/**
 * A name-based UUID, as RFC 9562 Section 5.5 defines version 5
 *
 * The same namespace and name always give the same identifier, which is what lets two devices act on one thing without agreeing on an identifier first: the wallet's default categories, and a planned payment's occurrences (docs/architecture.md)
 *
 * @param namespace A UUID, which is read as the sixteen bytes it stands for rather than as its text
 * @param name Anything identifying the thing inside that namespace, hashed as UTF-8
 */
export function uuidv5(namespace: string, name: string): string {
  const bytes = sha1
    .create()
    .update(parseUuid(namespace))
    .update(new TextEncoder().encode(name))
    .digest()
    .subarray(0, 16)

  // version 5 in the high nibble of byte 6, and the RFC 4122 variant in the top two bits of byte 8
  bytes[6] = (bytes[6]! & 0x0f) | 0x50
  bytes[8] = (bytes[8]! & 0x3f) | 0x80

  return formatUuid(bytes)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseUuid(uuid: string): Uint8Array {
  if (!UUID.test(uuid)) {
    throw new Error(`Namespace ${uuid} is not a UUID`)
  }
  const hex = uuid.replaceAll('-', '')
  return Uint8Array.from({ length: 16 }, (_, i) =>
    parseInt(hex.slice(i * 2, i * 2 + 2), 16),
  )
}

function formatUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-')
}
