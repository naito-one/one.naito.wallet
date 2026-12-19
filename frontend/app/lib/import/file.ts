import { MAX_IMPORT_BYTES, detectImport } from './registry'
import {
  SPREADSHEET_EXTENSIONS,
  readArchiveSheets,
  readSheets,
  type Sheet,
} from './sheet'
import { isSqlite } from './sqlite'
import { ImportError, type ImportDetection } from './types'
import { unzip } from './zip'

/**
 * A file the user chose to import: a spreadsheet to pick rows from, or a file of a format we read whole
 */
export type ChosenFile =
  | { kind: 'sheet'; sheets: Sheet[] }
  | { kind: 'detection'; detection: ImportDetection }

/**
 * Value of the `accept` attribute of an input choosing a file to import
 */
// extensions only. When the list holds a MIME type, UFileUpload refuses every dropped file of another type
// Android's file picker filters by MIME type. It has no MIME type for extensions such as .mmbak, and greys those files out
export const IMPORT_ACCEPT =
  import.meta.client && /Android/i.test(navigator.userAgent)
    ? '*'
    : '.csv,.tsv,.txt,.xls,.xlsx,.ods,.zip,.mmbak,.sqlite,.json'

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
  // a ZIP archive holds either a database, such as Actual Budget's export, or CSV files, such as YNAB's export
  if (/\.zip$/i.test(file.name)) {
    const files = await unzip(bytes)
    return files.some(([, content]) => isSqlite(content))
      ? { kind: 'detection', detection: detectImport(files) }
      : { kind: 'sheet', sheets: await readArchiveSheets(files) }
  }
  if (SPREADSHEET_EXTENSIONS.test(file.name)) {
    return { kind: 'sheet', sheets: await readSheets(bytes, file.name) }
  }
  return { kind: 'detection', detection: detectImport(bytes) }
}
