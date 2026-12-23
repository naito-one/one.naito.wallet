import { MAX_IMPORT_BYTES, detectImport } from './registry'
import {
  SPREADSHEET_EXTENSIONS,
  readArchiveSheets,
  readSheets,
  type Sheet,
} from './sheet'
import { isSqlite } from './sqlite'
import { readStatement, STATEMENT_EXTENSIONS } from './statement'
import { ImportError, type ImportDetection } from './types'
import { unzip } from './zip'

/**
 * A file the user chose to import: a spreadsheet or a bank statement to pick rows from, or a file of a format we read whole
 *
 * A statement is read as a sheet with `STATEMENT_SETTINGS`
 */
export type ChosenFile =
  | { kind: 'sheet'; sheets: Sheet[] }
  | { kind: 'statement'; sheet: Sheet }
  | { kind: 'detection'; detection: ImportDetection }

/**
 * Value of the `accept` attribute of an input choosing a file to import
 */
// extensions only. When the list holds a MIME type, UFileUpload refuses every dropped file of another type
// Android's file picker filters by MIME type. It has no MIME type for extensions such as .mmbak, and greys those files out
export const IMPORT_ACCEPT =
  import.meta.client && /Android/i.test(navigator.userAgent)
    ? '*'
    : [
        '.csv,.tsv,.txt,.xls,.xlsx,.ods,.zip,.mmbak,.sqlite,.json',
        ...STATEMENT_EXTENSIONS,
      ].join(',')

/**
 * Read a file the user chose to import
 *
 * @throws ImportError if the file is too large or no format reads it
 * @throws Error if the spreadsheet can't be read
 */
export async function readImportFile(file: File): Promise<ChosenFile> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new ImportError('tooLarge')
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  // a ZIP archive holds a database (Actual Budget's export), a bank's daily statements, or CSV files (YNAB's export)
  if (/\.zip$/i.test(file.name)) {
    const files = await unzip(bytes)
    if (files.some(([, content]) => isSqlite(content))) {
      return { kind: 'detection', detection: detectImport(files) }
    }
    const statement = readStatement(files.map(([, content]) => content))
    return statement
      ? { kind: 'statement', sheet: statement }
      : { kind: 'sheet', sheets: await readArchiveSheets(files) }
  }
  // a statement is recognised by its content, since MT940 files often end in .txt like a CSV file
  const statement = readStatement([bytes])
  if (statement) {
    return { kind: 'statement', sheet: statement }
  }
  if (SPREADSHEET_EXTENSIONS.test(file.name)) {
    return { kind: 'sheet', sheets: await readSheets(bytes, file.name) }
  }
  return { kind: 'detection', detection: detectImport(bytes) }
}
