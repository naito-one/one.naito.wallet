import { actualFormat } from './actual'
import { budgetBakersFormat } from './budgetbakers'
import { moneyManagerFormat } from './moneymanager'
import { oneNaitoWalletFormat } from './one.naito.wallet'
import { isSqlite, openSqlite } from './sqlite'
import { walletSpaFormat } from './wallet-spa'
import {
  ImportError,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'
import type { ZipFiles } from './zip'

/**
 * Every supported import format, in the order we try them
 */
// our own format comes first, because it is the most common and the cheapest to rule out
export const IMPORT_FORMATS: ImportFormat[] = [
  oneNaitoWalletFormat,
  budgetBakersFormat,
  walletSpaFormat,
  moneyManagerFormat,
  actualFormat,
]

/**
 * Names of the apps whose spreadsheet exports we recognise the columns of, as their vendors write them
 */
export const SPREADSHEET_APPS = ['Monarch', 'YNAB']

/**
 * Names of the apps we plan to import from, as their vendors write them
 *
 * Shown with the supported formats, so a user whose app is missing knows to ask for it
 */
export const PLANNED_IMPORT_FORMATS = [
  'nerdwallet',
  'Quicken',
  'Rocket Money',
  'WalletHub',
]

/**
 * Largest file we import, in bytes
 */
// we parse the whole file on the main thread, so a larger file freezes the tab. a wallet of a hundred thousand records is a few megabytes of JSON
export const MAX_IMPORT_BYTES = 128 * 1024 * 1024

/**
 * Open a SQLite database. Null if we can't read it
 */
function trySqlite(bytes: Uint8Array): ImportSource['sqlite'] {
  try {
    return openSqlite(bytes)
  } catch {
    // a database we can't read, such as one in UTF-16, is no format we know
    return null
  }
}

/**
 * Parse the file once for every format
 *
 * @param file Text, bytes, or the files of a ZIP archive. An archive gives its SQLite database and its JSON file
 */
export function readImportSource(
  file: string | Uint8Array | ZipFiles,
): ImportSource {
  if (Array.isArray(file)) {
    const database = file.find(([, bytes]) => isSqlite(bytes))?.[1]
    const json = file.find(([name]) => name.endsWith('.json'))?.[1]
    let parsed: unknown
    try {
      parsed = json && JSON.parse(new TextDecoder().decode(json))
    } catch {
      // a broken JSON file still leaves the database to read
    }
    return {
      text: '',
      json: parsed,
      sqlite: database ? trySqlite(database) : null,
    }
  }
  if (typeof file !== 'string' && isSqlite(file)) {
    return { text: '', json: undefined, sqlite: trySqlite(file) }
  }
  const text = typeof file === 'string' ? file : new TextDecoder().decode(file)
  try {
    return { text, json: JSON.parse(text), sqlite: null }
  } catch {
    // formats reading CSV or XML use the text
    return { text, json: undefined, sqlite: null }
  }
}

/**
 * Attempt to detect the format of a file using all registered formats
 *
 * @throws ImportError with `unsupported` if no format recognises the file, or whatever the detected format threw
 */
export function detectImport(
  file: string | Uint8Array | ZipFiles,
): ImportDetection {
  const source = readImportSource(file)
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
