import type { CellObject, WorkBook } from 'xlsx'
import { isZip, type ZipFiles } from '../zip'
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
 * A ZIP archive as SheetJS's CFB reads it
 */
interface Zip {
  FullPaths: string[]
  FileIndex: { name: string; type: number; content: Uint8Array }[]
}

// a character beyond the 16-bit range, such as an emoji, written as an XML entity
const ASTRAL_ENTITY = /&#(?:x([0-9a-f]{5,6})|(\d{5,7}));/gi

/**
 * Decode a text file as UTF-8, or as Windows-1252 if it isn't valid UTF-8. Many banks still export Windows-1252
 */
export function decodeText(bytes: Uint8Array): string {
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
 * Read a workbook, keeping its emojis
 *
 * Money Manager writes every emoji as an XML character entity. SheetJS reads such an entity with `String.fromCharCode` and gets a wrong character. So we write those entities as characters before SheetJS reads the XML
 */
function readWorkbook(bytes: Uint8Array): WorkBook {
  // cellNF keeps the number format. It tells a date cell from a number
  const options = { type: 'array', cellNF: true } as const
  if (!isZip(bytes)) {
    return XLSX.read(bytes, options)
  }
  const zip = XLSX.CFB.read(bytes, { type: 'array' }) as Zip
  let repaired = false
  for (const entry of zip.FileIndex) {
    if (!entry.name.endsWith('.xml') || !entry.content?.length) {
      continue
    }
    const xml = new TextDecoder().decode(entry.content)
    const fixed = xml.replace(ASTRAL_ENTITY, (entity, hex, decimal) => {
      const code = hex ? parseInt(hex, 16) : Number(decimal)
      return code > 0xffff && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : entity
    })
    if (fixed !== xml) {
      entry.content = new TextEncoder().encode(fixed)
      repaired = true
    }
  }
  if (!repaired) {
    return XLSX.read(bytes, options)
  }
  const { parse_zip } = XLSX as unknown as {
    parse_zip(zip: Zip, options: object): WorkBook
  }
  return parse_zip(zip, options)
}

/**
 * Read every CSV file of a ZIP archive, each as a sheet named after its file. YNAB exports such an archive
 *
 * @throws Error if the archive holds no CSV file
 */
export async function readArchiveSheets(files: ZipFiles): Promise<Sheet[]> {
  XLSX ??= await import('xlsx')
  const sheets = files.flatMap(([name, content]) =>
    TEXT_EXTENSIONS.test(name)
      ? bookSheets(
          XLSX.read(decodeText(content), { type: 'string', raw: true }),
        ).map((sheet) => ({
          ...sheet,
          name: name.replace(TEXT_EXTENSIONS, ''),
        }))
      : [],
  )
  if (sheets.length === 0) {
    throw new Error('The archive holds no CSV file')
  }
  return sheets
}

function bookSheets(book: WorkBook): Sheet[] {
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
  return bookSheets(
    TEXT_EXTENSIONS.test(name)
      ? // raw keeps every value as text, so we read amounts and dates with the decimal mark and date order the user confirms
        XLSX.read(decodeText(bytes), { type: 'string', raw: true })
      : readWorkbook(bytes),
  )
}
