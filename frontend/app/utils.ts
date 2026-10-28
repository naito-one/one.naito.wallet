import Color from 'colorjs.io'
import { Buffer } from 'buffer'
import { z } from 'zod'
import { nextTick } from 'vue'

export function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64')
}

/**
 * Decode base64 or base64url into a plain `Uint8Array`, which PGlite `bytea` columns expect
 */
export function fromBase64(base64: string): Uint8Array {
  return new Uint8Array(Buffer.from(base64, 'base64'))
}

/**
 * Encode as base64url without padding (RFC 4648, Section 5)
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
 * Wait until the DOM is updated and painted
 */
export async function runAfterRedraw() {
  await nextTick()

  await new Promise((resolve) => {
    requestAnimationFrame(() => {
      // the second frame starts after the first one painted
      requestAnimationFrame(resolve)
    })
  })
}

/**
 * `content` prop for a `UModal` or `UPopover`. Stops it from focusing its first field when it opens. On mobile, a focused field opens the keyboard and shifts the layout
 */
export const noOpenAutoFocus = {
  onOpenAutoFocus: (event: Event) => event.preventDefault(),
}

const black = new Color('black')
const white = new Color('white')

function toOKLCH(color: string | Color) {
  return new Color(color).to('oklch')
}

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
 * Pull a color's lightness toward middle gray when it is close to black or white
 *
 * @param threshold How close to 0 or 1 the OKLCH lightness can get
 * @param nudgeAmount How much lightness to move it by
 */
export function adjustBackgroundColor(
  backgroundColor: string | Color,
  threshold = 0.15,
  nudgeAmount = 0.1,
) {
  const bg = toOKLCH(backgroundColor)
  let L = bg.l!

  if (L > 1 - threshold) {
    L = Math.max(0.5, L - nudgeAmount)
  } else if (L < threshold) {
    L = Math.min(0.5, L + nudgeAmount)
  }

  const adjusted = bg.clone()
  adjusted.l = L
  return adjusted
}

/**
 * Get a lighter and a darker variant of a background color, as sRGB for CSS
 *
 * @param step How much OKLCH lightness to add and remove
 * @param hueShift Degrees the lighter variant's hue rotates by. The darker one rotates the other way
 */
export function getControlColors(
  backgroundColor: string | Color,
  step = 0.1,
  hueShift = 0,
) {
  const bg = toOKLCH(backgroundColor)

  const lighter = bg.clone()
  lighter.l = Math.min(1, bg.l! + step)
  if (hueShift !== 0) {
    lighter.h = ((bg.h ?? 0) + hueShift + 360) % 360
  }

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
 * Returns true if the string is a UUID, in any version
 *
 * PGlite throws on a `uuid` comparison against anything else, so check route params with this first
 */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}

/**
 * Returns true if `search` is blank, or one of `fields` contains it, ignoring case
 */
export function matchesSearch(
  search: string,
  fields: (string | null | undefined)[],
): boolean {
  const needle = search.trim().toLowerCase()
  return (
    !needle || fields.some((field) => field?.toLowerCase().includes(needle))
  )
}

/**
 * Hand `text` to the browser as a file the user downloads
 *
 * We release the object URL on the next tick, because Safari reads it after the click returns
 */
export function downloadFile(text: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
}
