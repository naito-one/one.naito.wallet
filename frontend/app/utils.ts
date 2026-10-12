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

// Convert any input color to an OKLCH Color object
function toOKLCH(color: string | Color) {
  return new Color(color).to('oklch')
}

// Convert back to sRGB for CSS
export function toSRGB(color: Color) {
  return color.to('srgb').toString()
}

/**
 * True if black text reads better than white text over `backgroundColor`, by APCA contrast
 *
 * @param backgroundColor Any color notation `colorjs.io` parses, such as a HEX string
 */
export function useBlackText(backgroundColor: string | Color) {
  const background = new Color(backgroundColor)
  return (
    Math.abs(background.contrast(black, 'APCA')) >
    Math.abs(background.contrast(white, 'APCA'))
  )
}

/**
 * Nudges a background color away from extreme lightness values.
 * @param backgroundColor - The user-chosen accent color.
 * @param threshold - How close to 0 or 1 (in OKLCH L) is "too close". Default: 0.15
 * @param nudgeAmount - How much to pull it toward the average gray. Default: 0.1
 * @returns Adjusted background color in OKLCH.
 */
export function adjustBackgroundColor(
  backgroundColor: string | Color,
  threshold = 0.15,
  nudgeAmount = 0.1,
) {
  const bg = toOKLCH(backgroundColor)
  // OKLCH lightness is roughly 0–1
  let L = bg.l!

  // if too bright, pull down toward average gray (0.5)
  if (L > 1 - threshold) {
    L = Math.max(0.5, L - nudgeAmount)
  }
  // if too dark, pull up toward average gray
  else if (L < threshold) {
    L = Math.min(0.5, L + nudgeAmount)
  }

  // create a new color with the adjusted lightness
  const adjusted = bg.clone()
  adjusted.l = L
  return adjusted
}

/**
 * Generates a lighter and darker variant of a background color.
 * @param backgroundColor - The (already adjusted) background.
 * @param step - The perceptual lightness step (e.g., 0.1 for a subtle shift).
 * * @param hueShift - Degrees to rotate the hue for each variant. Lighter rotates +hueShift, darker rotates -hueShift (toward cooler). 0 disables the shift.
 * @returns Hex strings for CSS.
 */
export function getControlColors(
  backgroundColor: string | Color,
  step = 0.1,
  hueShift = 0,
) {
  const bg = toOKLCH(backgroundColor)

  // lighter variant: increase L, but don't exceed 1
  const lighter = bg.clone()
  lighter.l = Math.min(1, bg.l! + step)
  if (hueShift !== 0) {
    lighter.h = ((bg.h ?? 0) + hueShift + 360) % 360
  }

  // darker variant: decrease L, but don't go below 0
  const darker = bg.clone()
  darker.l = Math.max(0, bg.l! - step)
  if (hueShift !== 0) {
    darker.h = ((bg.h ?? 0) - hueShift + 360) % 360
  }

  return {
    lighter: toSRGB(lighter),
    darker: toSRGB(darker),
  }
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

/**
 * Hand `text` to the browser as a file the user downloads
 *
 * The object URL is released on the next tick rather than straight away: Safari reads the URL after the click returns, and a released one downloads nothing
 */
export function downloadFile(text: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
}
