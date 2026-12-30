import { isZeroMoney, moneySign, type Money } from '../../money'
import type { ReadSettings, Sheet } from '../sheet'
import { decodeText } from '../sheet/read'
import { isCamt, readCamt } from './camt'
import { isMt940, readMt940 } from './mt940'
import { isOfx, readOfx } from './ofx'
import { isQif, readQif } from './qif'

/**
 * One payment of a bank statement
 */
export interface StatementLine {
  /**
   * `YYYY-MM-DD`. Null if the file's date can't be read
   */
  date: string | null
  /**
   * Null if the file's amount can't be read
   */
  amount: Money | null
  payee: string | null
  description: string | null
  /**
   * The bank's id of the account, such as its IBAN. Empty if the file has no account id
   */
  account: string
  currency: string | null
  category: string | null
  /**
   * Category inside `category`
   */
  subcategory: string | null
  /**
   * Account the payment moves money to or from, for a transfer
   */
  transferTo: string | null
  /**
   * True if the bank has yet to book the payment, such as a card payment it only reserved
   */
  pending: boolean
}

/**
 * User-facing names of the bank statement formats we read
 */
export const STATEMENT_FORMATS = ['CAMT.053', 'MT940', 'OFX', 'QIF']

/**
 * Matches the file names of the bank statement formats, for a file picker
 */
export const STATEMENT_EXTENSIONS = [
  '.xml',
  '.sta',
  '.mt940',
  '.940',
  '.942',
  '.ofx',
  '.qfx',
  '.qif',
]

/**
 * Template signature shared by every statement. This one template remembers the decisions for the accounts of every bank
 */
export const STATEMENT_SIGNATURE = 'statement'

/**
 * How `readRows` reads the sheet of a statement. The user can only change `cleanText`
 */
export const STATEMENT_SETTINGS: ReadSettings = {
  header: 0,
  roles: [
    'date',
    'amount',
    'payee',
    'description',
    'account',
    'currency',
    'category',
    'subcategory',
    'kind',
    'pending',
  ],
  dateOrder: 'ymd',
  decimal: '.',
  cleanText: true,
}

// order matters: an OFX file in XML also starts with an XML declaration
const FORMATS = [
  { matches: isOfx, read: readOfx },
  { matches: isCamt, read: readCamt },
  { matches: isMt940, read: readMt940 },
  { matches: isQif, read: readQif },
]

// enough to hold the header of any of the formats, so a large spreadsheet isn't decoded only to be ruled out
const HEAD_BYTES = 64 * 1024

/**
 * Get the encoding named by the byte order mark `bytes` start with
 */
function bomEncoding(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return 'utf-8'
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return 'utf-16le'
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return 'utf-16be'
  }
  return null
}

/**
 * Decode a statement in the encoding it declares, with a BOM, an XML declaration or an OFX `CHARSET` header. Otherwise as UTF-8, or Windows-1252 if it isn't valid UTF-8
 */
function decodeStatement(bytes: Uint8Array, head: string): string {
  const bom = bomEncoding(bytes)
  if (bom) {
    return new TextDecoder(bom).decode(bytes)
  }
  const declared =
    /^\s*<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i.exec(head)?.[1] ??
    /^CHARSET:\s*(\S+)/m.exec(head)?.[1]
  // OFX names Windows code pages by their number alone
  const label =
    declared && /^\d+$/.test(declared) ? `windows-${declared}` : declared
  if (!label || /^(utf-?8|none)$/i.test(label)) {
    return decodeText(bytes)
  }
  try {
    return new TextDecoder(label).decode(bytes)
  } catch {
    // a label TextDecoder doesn't know
    return decodeText(bytes)
  }
}

/**
 * Get the cells of a statement line, in the order of `STATEMENT_SETTINGS.roles`
 *
 * A transfer puts its other account in the category column, and a kind saying which way the money goes. `readRows` reads transfers from these two columns
 */
function cells(line: StatementLine): Sheet['rows'][number] {
  const kind =
    line.transferTo && line.amount !== null
      ? moneySign(line.amount) < 0
        ? 'transfer out'
        : 'transfer in'
      : null
  return [
    line.date,
    line.amount,
    line.payee,
    line.description,
    line.account || null,
    line.currency,
    line.transferTo ?? line.category,
    line.transferTo ? null : line.subcategory,
    kind,
    line.pending ? 'pending' : null,
  ]
}

/**
 * Read the payments of the bank statements among `files`. Lines of a zero amount, such as a card check, are left out
 *
 * @returns null if no file is a statement
 */
export function readStatementLines(
  files: Uint8Array[],
): StatementLine[] | null {
  const lines: StatementLine[] = []
  let found = false
  for (const bytes of files) {
    // latin1 decodes any byte, so we can look for each format's markers before knowing the encoding. A BOM gives the encoding directly
    const head = new TextDecoder(bomEncoding(bytes) ?? 'latin1').decode(
      bytes.subarray(0, HEAD_BYTES),
    )
    const format = FORMATS.find((one) => one.matches(head))
    if (format) {
      found = true
      lines.push(...format.read(decodeStatement(bytes, head)))
    }
  }
  if (!found) {
    return null
  }
  return lines.filter(
    (line) => line.amount === null || !isZeroMoney(line.amount),
  )
}

/**
 * Read the bank statements among `files` as one sheet, to read with `STATEMENT_SETTINGS`
 *
 * @returns null if no file is a statement
 */
export function readStatement(files: Uint8Array[]): Sheet | null {
  const lines = readStatementLines(files)
  if (!lines) {
    return null
  }
  return {
    name: 'Statement',
    rows: [[...STATEMENT_SETTINGS.roles], ...lines.map(cells)],
  }
}
