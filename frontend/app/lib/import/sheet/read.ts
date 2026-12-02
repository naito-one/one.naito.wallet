import type { CellObject, WorkBook } from 'xlsx'
import { serialToText, type Cell } from './values'

/**
 * One sheet of a workbook, or the only one of a CSV file. Rows keep their place in the file, empty ones included
 */
export interface Sheet {
  name: string
  rows: Cell[][]
}

/**
 * User-facing names of the spreadsheet formats we read
 */
export const SPREADSHEET_FORMATS = ['CSV', 'Excel', 'OpenDocument']

/**
 * Matches the file names we read as a spreadsheet rather than as a wallet export
 */
export const SPREADSHEET_EXTENSIONS = /\.(csv|tsv|txt|xls|xlsx|ods)$/i

const TEXT_EXTENSIONS = /\.(csv|tsv|txt)$/i

/**
 * Decode a text file as UTF-8, or as Windows-1252 if it isn't valid UTF-8. Many banks still export Windows-1252
 */
function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

function readCell(cell: CellObject | undefined, date1904: boolean): Cell {
  if (!cell || cell.t === 'e' || cell.t === 'z') {
    return null
  }
  if (cell.t === 'n') {
    const isDate = cell.z !== undefined && XLSX.SSF.is_date(cell.z)
    return isDate
      ? serialToText(cell.v as number, date1904)
      : (cell.v as number)
  }
  const text = String(cell.v ?? '').trim()
  return text === '' ? null : text
}

let XLSX: typeof import('xlsx')

/**
 * Read every sheet of a spreadsheet or CSV file
 *
 * @param name File name. Its extension tells a CSV file from a workbook
 * @throws Error if the file is no spreadsheet SheetJS can read
 */
export async function readSheets(
  bytes: Uint8Array,
  name: string,
): Promise<Sheet[]> {
  // SheetJS is large, so only the pages that read a spreadsheet load it
  XLSX ??= await import('xlsx')
  let book: WorkBook
  if (TEXT_EXTENSIONS.test(name)) {
    // raw keeps every value as text, so we read amounts and dates with the decimal mark and date order the user confirms
    book = XLSX.read(decodeText(bytes), { type: 'string', raw: true })
  } else {
    // cellNF keeps the number format. It tells a date cell from a number
    book = XLSX.read(bytes, { type: 'array', cellNF: true })
  }
  const date1904 = Boolean(book.Workbook?.WBProps?.date1904)
  return book.SheetNames.map((sheetName) => {
    const sheet = book.Sheets[sheetName]!
    const rows: Cell[][] = []
    if (sheet['!ref']) {
      const range = XLSX.utils.decode_range(sheet['!ref'])
      for (let r = range.s.r; r <= range.e.r; r++) {
        const row: Cell[] = []
        for (let c = range.s.c; c <= range.e.c; c++) {
          const cell = sheet[XLSX.utils.encode_cell({ r, c })] as
            CellObject | undefined
          row.push(readCell(cell, date1904))
        }
        rows.push(row)
      }
    }
    return { name: sheetName, rows }
  })
}
