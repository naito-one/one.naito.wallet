import { budgetBakersFormat } from './budgetbakers'
import { oneNaitoWalletFormat } from './one.naito.wallet'
import {
  ImportError,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * Every format the app reads, tried in this order
 *
 * The app's own format comes first, since it is the one a file is most often of and it is the cheapest to rule out
 */
export const IMPORT_FORMATS: ImportFormat[] = [
  oneNaitoWalletFormat,
  budgetBakersFormat,
]

/**
 * The apps we mean to read a file from and do not yet, named the way they name themselves
 *
 * Shown beside the formats that do work, so a user whose app is on neither list knows to ask for it rather than guessing that the file was the problem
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
 * The largest file the app reads
 *
 * A file is read into memory whole and parsed in the page's own thread, so a larger one freezes the tab rather than failing. Far above any real export: a wallet of a hundred thousand records is a few megabytes of JSON
 */
export const MAX_IMPORT_BYTES = 128 * 1024 * 1024

/**
 * The file, parsed once for every format to read rather than once per format
 */
export function readImportSource(text: string): ImportSource {
  try {
    return { text, json: JSON.parse(text) }
  } catch {
    // a format reading CSV or XML still recognises its own file off the text
    return { text, json: undefined }
  }
}

/**
 * What the first format that recognises the file read off it
 *
 * Throws an `ImportError` with `unsupported` when no format recognises it, and whatever a format threw when it recognised the file and could not read it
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
 * How a format is named on screen, for a detection naming it by identifier
 */
export function importFormatLabel(name: string): string {
  return IMPORT_FORMATS.find((format) => format.name === name)?.label ?? name
}
