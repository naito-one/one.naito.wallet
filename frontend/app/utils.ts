import { Buffer } from 'buffer'
import { z } from 'zod'

export function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64')
}

/**
 * A plain `Uint8Array` rather than a `Buffer`, as a PGlite `bytea` column holds
 */
export function fromBase64(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, 'base64'))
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
