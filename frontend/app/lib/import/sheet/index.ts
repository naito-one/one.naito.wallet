import { parseCurrency } from '../../currencies'
import { addMoney, negateMoney, type Money } from '../../money'
import { KINDS, PENDING, words, YES_NO, type Role } from './keywords'
import type { Sheet } from './read'
import { cleanText } from './text'
import {
  amountCurrency,
  parseAmount,
  parseDate,
  type Cell,
  type DateOrder,
  type DecimalMark,
} from './values'

export {
  analyseSheet,
  askedRoles,
  fittingRoles,
  withRole,
  type Layout,
} from './columns'
export { ROLES, type Role } from './keywords'
export {
  SPREADSHEET_EXTENSIONS,
  SPREADSHEET_FORMATS,
  readArchiveSheets,
  readSheets,
  type Sheet,
} from './read'
export type { Cell, DateOrder, DecimalMark } from './values'

/**
 * How to read the rows of a sheet, as detected and confirmed by the user
 */
export interface ReadSettings {
  /**
   * Index of the header row, -1 if the sheet has none
   */
  header: number
  roles: Role[]
  dateOrder: DateOrder
  decimal: DecimalMark
  /**
   * True to read the payee and the purpose of the payment from the description with `cleanText`, in rows without a payee of their own
   */
  cleanText: boolean
}

/**
 * One row of a sheet, read with the confirmed settings. A field is null when the row holds nothing readable for it
 */
export interface SourceRow {
  /**
   * Index of the row in the sheet
   */
  index: number
  datetime: Date | null
  value: Money | null
  payee: string | null
  description: string | null
  account: string | null
  category: string | null
  /**
   * Category inside `category`
   */
  subcategory: string | null
  labels: string[]
  currency: string | null
  /**
   * True if the file marks the row as a transfer between two accounts
   */
  transfer: boolean
  /**
   * Account at the other end of a transfer, when the file names it
   */
  toAccount: string | null
  /**
   * True if the bank has yet to book the payment, such as a card payment it only reserved
   */
  pending: boolean
  /**
   * The payee and description cells as written, before any cleanup. `importedId` derives the record's id from them
   */
  text: string
}

function cellText(cell: Cell | undefined): string | null {
  if (cell === null || cell === undefined) {
    return null
  }
  // a leading ' stops a spreadsheet from running the text as a formula. Our CSV export writes it
  const text = String(cell)
    .trim()
    .replace(/^'(?=[=+\-@\t\r'])/, '')
  return text === '' ? null : text
}

// how YNAB writes the payee of a transfer
const TRANSFER_PAYEE = /^transfer\s*:\s*(.+)$/i

/**
 * Read the rows of `sheet` below its header, skipping empty ones
 */
export function readRows(sheet: Sheet, settings: ReadSettings): SourceRow[] {
  const { roles, decimal } = settings
  const body = sheet.rows
    .map((cells, index) => ({ cells, index }))
    .slice(settings.header + 1)
    .filter(({ cells }) => cells.some((cell) => cellText(cell) !== null))
  const columnsOf = (role: Role) =>
    roles.flatMap((r, c) => (r === role ? [c] : []))
  const textOf = (cells: Cell[], role: Role) =>
    columnsOf(role)
      .map((c) => cellText(cells[c]))
      .filter((text) => text !== null)
      .join('\n') || null
  const amountOf = (cells: Cell[], role: Role) =>
    columnsOf(role)
      .map((c) => parseAmount(cells[c] ?? null, decimal))
      .find((value) => value !== null) ?? null
  const currencyOf = (cells: Cell[]) => {
    const written = textOf(cells, 'currency')
    if (written) {
      return parseCurrency(written, [])
    }
    const amounts = (['amount', 'credit', 'debit'] as const).flatMap(columnsOf)
    return (
      amounts
        .map((c) => amountCurrency(cells[c] ?? null))
        .find((currency) => currency !== null) ?? null
    )
  }

  // a bank writes its debits either negative or positive, and a credit can be a negative reversal. Each column follows the sign most of its values have
  const flips = (role: 'credit' | 'debit') => {
    const values = body
      .map(({ cells }) => amountOf(cells, role))
      .filter((value) => value !== null)
    const negative = values.filter((value) => value.startsWith('-')).length
    const mostlyNegative = negative > values.length / 2
    return role === 'debit' ? !mostlyNegative : mostlyNegative
  }
  const flipCredit = flips('credit')
  const flipDebit = flips('debit')
  const signed = (value: Money | null, flip: boolean) =>
    value !== null && flip ? negateMoney(value) : value

  return body.map(({ cells, index }) => {
    let value = amountOf(cells, 'amount')
    if (value === null) {
      const credit = signed(amountOf(cells, 'credit'), flipCredit)
      const debit = signed(amountOf(cells, 'debit'), flipDebit)
      value =
        credit !== null && debit !== null
          ? addMoney(credit, debit)
          : (credit ?? debit)
    }
    let payee = textOf(cells, 'payee')
    let description = textOf(cells, 'description')
    const text = [payee, description].filter(Boolean).join('\n')
    // a row with a payee of its own has a description that is only a description
    if (settings.cleanText && description && !payee) {
      const cleaned = cleanText(description)
      payee = cleaned.payee
      description = cleaned.description
    }
    let category = textOf(cells, 'category')
    let subcategory = textOf(cells, 'subcategory')
    let toAccount: string | null = null
    const kind = KINDS.get(words(textOf(cells, 'kind') ?? '').join(' '))
    if (kind && value !== null) {
      const positive = value.startsWith('-') ? negateMoney(value) : value
      value = kind.sign < 0 ? negateMoney(positive) : positive
    }
    if (kind?.transfer) {
      // the category column names the other account
      toAccount = category
      category = null
      subcategory = null
    }
    const marked = YES_NO.get(words(textOf(cells, 'transfer') ?? '').join(' '))
    if (marked) {
      // the category is the other app's own category of transfers
      category = null
      subcategory = null
    }
    const status = words(textOf(cells, 'pending') ?? '').join(' ')
    const transferTo = payee && TRANSFER_PAYEE.exec(payee)?.[1]
    if (transferTo) {
      toAccount = transferTo.trim()
      payee = null
    }
    return {
      index,
      datetime: parseDate(
        cellText(cells[columnsOf('date')[0]!]),
        settings.dateOrder,
      ),
      value,
      payee,
      description,
      account: textOf(cells, 'account'),
      category,
      subcategory: category ? subcategory : null,
      labels: (textOf(cells, 'labels') ?? '')
        .split(/[,;|\n]/)
        .map((label) => label.trim())
        .filter(Boolean),
      currency: currencyOf(cells),
      transfer: Boolean(kind?.transfer || marked || transferTo),
      toAccount,
      pending: PENDING.has(status) || YES_NO.get(status) === true,
      text,
    }
  })
}
