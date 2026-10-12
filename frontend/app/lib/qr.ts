import { renderSVG } from 'uqr'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { decodeGreeting } from './crypto/greeting'

// by default, the decoder fetches its WebAssembly from a CDN, which an offline app can't reach
// this only sets the path. we fetch nothing until the first `readBarcodes` call
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
})

/**
 * Render `text` as a QR code SVG, which scales to any width
 *
 * Always black on white, because cameras expect that contrast
 */
export function qrSvg(text: string): string {
  return renderSVG(text, { ecc: 'M', border: 4, pixelSize: 1 })
}

/**
 * Get the text of the first QR code in a camera frame or an image file. Null if there is none
 *
 * @param tryHarder Spend longer on skewed, blurry or dark codes. Good for a photo, too slow for every camera frame
 */
export async function decodeQr(
  source: Blob | ImageData,
  tryHarder = false,
): Promise<string | null> {
  const results = await readBarcodes(source, {
    formats: ['QRCode'],
    maxNumberOfSymbols: 1,
    tryHarder,
  })
  // an unreadable image format, like HEIC, gives one invalid result. we treat it like an image without a code
  return results.find((result) => result.isValid)?.text ?? null
}

/**
 * Get the greeting fragment of a scanned QR code, without its `#`. Null if the code holds something else
 *
 * Accepts both a whole greeting link and a bare fragment
 */
export function greetingFragment(text: string): string | null {
  const hash = text.indexOf('#')
  const fragment = hash === -1 ? text : text.slice(hash + 1)
  try {
    decodeGreeting(fragment)
  } catch {
    return null
  }
  return fragment
}
