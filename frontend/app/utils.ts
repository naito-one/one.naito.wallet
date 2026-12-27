import Color from 'colorjs.io'
import { Buffer } from 'buffer'
import { z } from 'zod'
import { nextTick } from 'vue'
import { readDecimal } from './lib/money'
import type { ShareOptions } from '@capacitor/share'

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
 * Whether a form field holds a number above zero, such as a rate
 */
export function isPositive(value: string): boolean {
  const text = readDecimal(value)
  return text !== null && Number(text) > 0
}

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
 * `content` prop for a `UModal` or `UPopover`. Focuses the overlay itself when it opens, instead of its first field. On mobile, a focused field opens the keyboard and shifts the layout
 */
export const noOpenAutoFocus = {
  onOpenAutoFocus: (event: Event) => {
    event.preventDefault()
    // a modal hides the page from screen readers, so the focus can't stay on the button that opened it
    const overlay = event.target as HTMLElement
    overlay.focus({ preventScroll: true })
  },
}

/**
 * `ui` prop for a toast filled with its colour, for a message the user must not miss. `UToast` has no `variant` prop to do this
 */
export const solidToast = {
  root: 'bg-(--toast-color) ring-(--toast-color)',
  icon: 'text-inverted',
  title: 'text-inverted',
  // a link takes the toast's text colour, and stands out by its underline
  description: 'text-inverted [&_a]:text-current',
  close: 'text-inverted hover:text-inverted/75',
  progress:
    '[&_[data-slot=base]]:bg-transparent [&_[data-slot=indicator]]:bg-(--ui-text-inverted)',
}

/**
 * Convert any colour `colorjs.io` parses to the lowercase `#rrggbb` we store. Null if it can't parse the value
 *
 * We drop transparency, and bring a colour outside sRGB to the closest one inside it
 */
export function hexColor(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  let color: Color
  try {
    color = new Color(value).to('srgb').toGamut()
  } catch {
    return null
  }
  color.alpha = 1
  return color.toString({ format: 'hex', collapse: false })
}

/**
 * Get a colour for a new account or label from its name. The same name always gets the same colour
 */
export function nameColor(name: string) {
  // FNV-1a
  let hash = 0x811c9dc5
  for (const char of name) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193)
  }
  const hue = (hash >>> 0) % 360
  return new Color('oklch', [0.6, 0.15, hue])
    .to('srgb')
    .toGamut()
    .toString({ format: 'hex' })
}

/**
 * Get the value of a form's colour field for a stored colour. Empty when the colour is the default made from `name`, so the field keeps following the name
 */
export function colorField(color: string, name: string) {
  return color.toLowerCase() === nameColor(name).toLowerCase() ? '' : color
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
 * Get the colors to draw chart series with. A color that repeats gets a slightly different lightness each time, so the series stay apart
 *
 * The first series with a color keeps it unchanged
 */
export function distinctChartColors(colors: string[]): string[] {
  const seen = new Map<string, number>()
  return colors.map((color) => {
    const repeats = seen.get(color) ?? 0
    seen.set(color, repeats + 1)
    if (repeats === 0) {
      return color
    }
    // alternately lighter and darker, a little further each time
    const shifted = toOKLCH(color)
    const step = Math.ceil(repeats / 2) * 0.06 * (repeats % 2 ? 1 : -1)
    shifted.l = Math.min(0.95, Math.max(0.15, shifted.l! + step))
    return toSRGB(shifted)
  })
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
 * A text file the user saves
 */
export interface TextFile {
  name: string
  type: string
  text: string
}

/**
 * Download a file in the browser, or open the share sheet with it in the apps
 *
 * Call it once per click. Browsers block every download after the first one a click starts.
 *
 * The apps' WebView ignores download links, so we write the file to the app's cache first. Resolves once the share sheet closes, even when the user cancelled it
 */
export async function saveFile({ name, type, text }: TextFile) {
  if (!import.meta.native) {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    // Safari reads the URL after the click returns
    setTimeout(() => URL.revokeObjectURL(url))
    return
  }
  const { Directory, Encoding, Filesystem } =
    await import('@capacitor/filesystem')
  const { uri } = await Filesystem.writeFile({
    path: name,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  })
  await share({ files: [uri] })
}

/**
 * Open the system's share sheet. Resolves when the user closes it without picking anything too
 */
export async function share(options: ShareOptions) {
  const { Share } = await import('@capacitor/share')
  try {
    await Share.share(options)
  } catch (e) {
    // the plugin rejects when the user closes the share sheet without picking anything
    if (!(e instanceof Error && /cancel/i.test(e.message))) throw e
  }
}

// bind parameters per query, far under Postgres's limit of 65535
const QUERY_PARAMS = 30_000

/**
 * Split `items` into parts that fit in one query. Each item takes `paramsPerItem` bind parameters
 */
export function queryChunks<T>(items: T[], paramsPerItem = 1): T[][] {
  const size = Math.floor(QUERY_PARAMS / paramsPerItem)
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  )
}

/**
 * BTCPay checkout language for each of our locale codes. BTCPay doesn't use the same codes as our `language` tags
 */
const BTCPAY_LANGUAGES: Record<string, string> = {
  en: 'en',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  zh: 'zh-SP',
  hi: 'hi',
  ru: 'ru-RU',
  ja: 'ja-JP',
  ar: 'ar',
}

/**
 * Add the language of the given locale to a BTCPay checkout link
 */
export function btcpayCheckout(link: string, locale: string): string {
  const url = new URL(link)
  url.searchParams.set('lang', BTCPAY_LANGUAGES[locale] ?? 'en')
  return url.toString()
}

/**
 * Our locale codes a Payrexx payment page can be shown in. Payrexx uses the same codes
 */
const PAYREXX_LANGUAGES = ['en', 'de', 'fr', 'es']

/**
 * Add the language of the given locale to the link of a Payrexx payment page. A locale Payrexx doesn't have gets English
 */
export function payrexxCheckout(link: string, locale: string): string {
  const url = new URL(link)
  // the link's path is `/`, and the page it opens is named in the query
  url.pathname = `/${PAYREXX_LANGUAGES.includes(locale) ? locale : 'en'}/`
  return url.toString()
}

/**
 * Split a transaction id in groups of five digits. Groups are easier to copy by hand
 */
export function formatTransactionId(transactionId: string): string {
  return (transactionId.match(/.{1,5}/g) ?? []).join(' ')
}

/**
 * Open the print dialog, where the user can also save a PDF. Only what the print styles show is printed, such as the content of a `PrintPage`
 *
 * The apps' WebView ignores `window.print()`, so they go through the system's print service instead
 *
 * @param name Name of the print job. Also the suggested file name of a saved PDF
 */
export async function printPage(name: string) {
  const { Printer } = await import('@capgo/capacitor-printer')
  await Printer.printWebView({ name })
}

/**
 * Open the date picker on a click, since desktop browsers only open it from their own icon
 */
export function openPicker(event: MouseEvent) {
  try {
    ;(event.target as HTMLInputElement).showPicker()
  } catch {
    // a browser without showPicker still lets the user type the date
  }
}
