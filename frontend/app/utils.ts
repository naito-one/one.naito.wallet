import { Buffer } from 'buffer'
import { z } from 'zod'

export function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64')
}

/**
 * A plain `Uint8Array` rather than a `Buffer`, as a PGlite `bytea` column holds
 *
 * Reads `toBase64Url`'s output too, since the decoder accepts the URL safe alphabet and restores missing padding
 */
export function fromBase64(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, 'base64'))
}

/**
 * Base64 with the URL and filename safe alphabet and no padding (RFC 4648, https://datatracker.ietf.org/doc/html/rfc4648#section-5 and https://datatracker.ietf.org/doc/html/rfc4648#section-3.2)
 */
export function toBase64Url(bytes: Uint8Array): string {
  // the browser's `buffer` polyfill has no "base64url" encoding
  return toBase64(bytes)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

export const coercedString = z.preprocess(
  (arg: string | number | null | undefined) => {
    if (arg === null || arg === undefined) {
      return ''
    }

    if (typeof arg === 'string') {
      return arg.trim()
    }
    if (typeof arg === 'number') {
      return arg.toString()
    }

    return ''
  },
  z.string(),
)
