import { renderSVG } from 'uqr'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { decodeGreeting } from './crypto/greeting'

// the decoder fetches its WebAssembly from a CDN unless told otherwise, which a self-hosted app has no reason to reach and an offline one can't. this only records where to look: nothing is fetched until the first `readBarcodes` call
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
})

/**
 * A QR code of `text` as an SVG element, sized in modules so the page can scale it to any width
 *
 * The modules are black on white in both themes, since that is the contrast a camera expects, and the error correction level is the middle one: a camera struggles more with small modules than with a damaged code, so the capacity goes into keeping the code small
 */
export function qrSvg(text: string): string {
  return renderSVG(text, { ecc: 'M', border: 4, pixelSize: 1 })
}

/**
 * The text of the first QR code in a camera frame or an image file, or null when it holds none
 *
 * @param tryHarder Spend longer on a code that is skewed, blurred or badly lit, which suits a photograph but is too slow to run on every camera frame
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
  // an image whose format the decoder can't read comes back as one invalid result rather than as none, so a HEIC photograph reads the same as a photograph of nothing
  return results.find((result) => result.isValid)?.text ?? null
}

/**
 * The greeting a scanned QR code introduces, as a link fragment without its `#`, or null when it carries something else
 *
 * A code holds the whole greeting link, so the fragment is what follows its first `#`. A code carrying the fragment on its own is read too, since that is what a link we hand over by other means is made of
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
