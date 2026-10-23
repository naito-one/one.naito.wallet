import { budgetBakersFormat } from './budgetbakers'
import { oneNaitoWalletFormat } from './one.naito.wallet'
import { walletSpaFormat } from './wallet-spa'
import {
  ImportError,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * Every supported import format, in the order we try them
 */
// our own format comes first, because it is the most common and the cheapest to rule out
export const IMPORT_FORMATS: ImportFormat[] = [
  oneNaitoWalletFormat,
  budgetBakersFormat,
  walletSpaFormat,
]

/**
 * Names of the apps we plan to import from, as their vendors write them
 *
 * Shown with the supported formats, so a user whose app is missing knows to ask for it
 */
export const PLANNED_IMPORT_FORMATS = [
  'Actual Budget',
  'Monarch',
  'Money Manager',
  'nerdwallet',
  'Quicken',
  'Rocket Money',
  'WalletHub',
  'YNAB',
]

/**
 * Largest file we import, in bytes
 */
// we parse the whole file on the main thread, so a larger file freezes the tab. a wallet of a hundred thousand records is a few megabytes of JSON
export const MAX_IMPORT_BYTES = 128 * 1024 * 1024

/**
 * Parse the file once for every format
 */
export function readImportSource(text: string): ImportSource {
  try {
    return { text, json: JSON.parse(text) }
  } catch {
    // formats reading CSV or XML use the text
    return { text, json: undefined }
  }
}

/**
 * Attempt to detect the format of the given text using all registered formats
 *
 * @throws ImportError with `unsupported` if no format recognises the text, or whatever the detected format threw
 */
export function detectImport(text: string): ImportDetection {
  const source = readImportSource(text)
  for (const format of IMPORT_FORMATS) {
    const detection = format.detect(source)
    if (detection) {
      return detection
    }
  }
  throw new ImportError('unsupported', 'No format recognises this file')
}

/**
 * Get the user-facing name of the format with id `name`
 */
export function importFormatLabel(name: string): string {
  return IMPORT_FORMATS.find((format) => format.name === name)?.label ?? name
}
