import Color from 'colorjs.io'
import { Buffer } from 'buffer'
import { z } from 'zod'
import { nextTick } from 'vue'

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

/**
 * Returns once it is safe to execute operations dependent on visual rendering
 */
export async function runAfterRedraw() {
  // wait for Vue DOM update
  await nextTick()

  // wait for browser paint to complete
  await new Promise((resolve) => {
    requestAnimationFrame(() => {
      // double rAF ensures one render has been completed
      requestAnimationFrame(resolve)
    })
  })
}

const black = new Color('black')
const white = new Color('white')

/**
 * True if black text reads better than white text over `backgroundColor`, by APCA contrast
 *
 * @param backgroundColor Any color notation `colorjs.io` parses, such as a HEX string
 */
export function useBlackText(backgroundColor: string) {
  const background = new Color(backgroundColor)
  return (
    Math.abs(background.contrast(black, 'WCAG21')) >
    Math.abs(background.contrast(white, 'WCAG21'))
  )
}

/**
 * Whether the string is a UUID, in any version
 *
 * A route parameter is checked with this before it reaches a query, since PGlite rejects a `uuid` comparison against anything else with an error rather than an empty result
 */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}
