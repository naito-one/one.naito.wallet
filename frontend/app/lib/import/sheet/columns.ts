import {
  headerMeanings,
  KINDS,
  ROLES,
  words,
  YES_NO,
  type HeaderMeaning,
  type Role,
} from './keywords'
import type { Sheet } from './read'
import {
  guessDateOrder,
  guessDecimal,
  parseAmount,
  parseDate,
  type Cell,
  type DateOrder,
  type DecimalMark,
} from './values'

/**
 * Where the table of a sheet starts and what each column holds
 */
export interface Layout {
  /**
   * Index of the header row, -1 if the sheet has none
   */
  header: number
  roles: Role[]
  /**
   * True for each column whose header named the role it holds
   */
  named: boolean[]
  /**
   * Columns whose data reads as dates, and as amounts
   */
  fitting: { date: number[]; amount: number[] }
  /**
   * Null if the dates read either way
   */
  dateOrder: DateOrder | null
  /**
   * Null if the amounts read either way
   */
  decimal: DecimalMark | null
  /**
   * True for the spreadsheet Money Manager exports. Its backup file holds more, such as the amount a transfer adds to the other account
   */
  moneyManager: boolean
}

/**
 * Headers of the spreadsheet Money Manager exports, as `words` reads them. The empty one is the code of the main currency, and its column holds the amount in that currency
 */
const MONEY_MANAGER_HEADERS = [
  'date',
  'account',
  'category',
  'subcategory',
  'note',
  '',
  'income expense',
  'tag',
  'description',
  'amount',
  'currency',
  'account',
]

// the note of a Money Manager record is who it was paid to. The last column is the amount in the account's currency. We ignore the Amount and Currency columns, because Currency is always the main currency, even when Amount is not
const MONEY_MANAGER_ROLES: Role[] = [
  'date',
  'account',
  'category',
  'subcategory',
  'payee',
  'ignore',
  'kind',
  'labels',
  'description',
  'ignore',
  'ignore',
  'amount',
]

function isMoneyManager(headers: Cell[]): boolean {
  return (
    headers.length === MONEY_MANAGER_HEADERS.length &&
    MONEY_MANAGER_HEADERS.every(
      (expected, c) =>
        expected === '' ||
        words(String(headers[c] ?? '')).join(' ') === expected,
    )
  )
}

// rows of data the detection reads. Enough to tell the columns apart
const SAMPLE = 500

// how far down the header row may sit, below the metadata some banks write first
const HEADER_SEARCH = 50

// a header row names at least this many columns
const HEADER_CELLS = 3

// a header confirms a column whose data mostly fits it. The data alone has to fit better
const CONFIRMS = 0.5
const INFERS = 0.8

function filled(cell: Cell): cell is string | number {
  return cell !== null && cell !== ''
}

function isDate(cell: Cell): boolean {
  return parseDate(cell, 'dmy') !== null || parseDate(cell, 'mdy') !== null
}

function isAmount(cell: Cell): boolean {
  return parseAmount(cell, '.') !== null || parseAmount(cell, ',') !== null
}

function hasCents(cell: Cell): boolean {
  if (typeof cell === 'number') {
    return !Number.isInteger(cell)
  }
  return /\d[.,]\d{1,2}(?!\d)/.test(cell ?? '')
}

function isCurrency(cell: Cell): boolean {
  return typeof cell === 'string' && /^[A-Z]{3}$/.test(cell.trim())
}

// a header names the column, so any short text without digits fits it
function isCurrencyName(cell: Cell): boolean {
  return typeof cell === 'string' && /^\D{1,10}$/u.test(cell.trim())
}

function isKind(cell: Cell): boolean {
  return typeof cell === 'string' && KINDS.has(words(cell).join(' '))
}

function isYesNo(cell: Cell): boolean {
  return YES_NO.has(words(String(cell)).join(' '))
}

function isText(cell: Cell): boolean {
  return typeof cell === 'string' && !isAmount(cell) && !isDate(cell)
}

function share(cells: Cell[], test: (cell: Cell) => boolean): number {
  return cells.length === 0 ? 0 : cells.filter(test).length / cells.length
}

/**
 * Get the index of the header row: the last row naming enough columns above the first row holding a date
 */
function findHeader(rows: Cell[][]): number {
  const firstDate = rows
    .slice(0, HEADER_SEARCH + 1)
    .findIndex((row) => row.some(isDate))
  const above =
    firstDate === -1 ? rows.slice(0, HEADER_SEARCH) : rows.slice(0, firstDate)
  for (let r = above.length - 1; r >= 0; r--) {
    const cells = above[r]!.filter(filled)
    if (cells.length >= HEADER_CELLS && cells.every(isText)) {
      return r
    }
  }
  return -1
}

function fits(meaning: HeaderMeaning, cells: Cell[]): boolean {
  switch (meaning) {
    case 'date':
    case 'valueDate':
      return share(cells, isDate) >= CONFIRMS
    case 'amount':
    case 'credit':
    case 'debit':
    case 'balance':
      return share(cells, isAmount) >= CONFIRMS
    case 'currency':
      return share(cells, isCurrencyName) >= CONFIRMS
    case 'kind':
      return share(cells, isText) >= CONFIRMS
    case 'transfer':
      return share(cells, isYesNo) >= CONFIRMS
    default:
      return true
  }
}

function mostlyNegative(cells: Cell[]): boolean {
  return (
    share(cells, (cell) => parseAmount(cell, '.')?.startsWith('-') ?? false) >
    0.5
  )
}

function readsAsDates(cells: Cell[]): boolean {
  return share(cells, isDate) >= INFERS
}

// an amount has cents somewhere, which tells it from a column of reference numbers
function readsAsAmounts(cells: Cell[]): boolean {
  return share(cells, isAmount) >= INFERS && cells.some(hasCents)
}

/**
 * Give each column a role from its header, then the columns left over a role from their data
 *
 * Each role goes to one column. A value date beats a booking date, and a balance is never imported
 */
function assignRoles(
  columns: Cell[][],
  headers: Cell[],
  body: Cell[][],
): { roles: Role[]; named: boolean[] } {
  const roles: Role[] = columns.map(() => 'ignore')
  const matches = columns.map((cells, c) => {
    const header = headers[c]
    return typeof header === 'string'
      ? headerMeanings(header).find((match) => fits(match.meaning, cells))
      : undefined
  })
  const meanings = matches.map((match) => match?.meaning)
  const valueDate = meanings.indexOf('valueDate')
  if (valueDate !== -1) {
    roles[valueDate] = 'date'
  }
  // with a category group, the category column holds the categories inside each group
  const grouped = meanings.includes('categoryGroup')
  const roleOf = (meaning: HeaderMeaning): Role | null => {
    switch (meaning) {
      case 'balance':
      case 'valueDate':
        return null
      case 'categoryGroup':
        return 'category'
      case 'category':
        return grouped ? 'subcategory' : 'category'
      default:
        return meaning
    }
  }
  // a header that is nothing but the name of a role gets it first, so "Category" beats "Category Group/Category"
  const order = columns
    .map((_, c) => c)
    .sort(
      (a, b) =>
        Number(Boolean(matches[b]?.exact)) - Number(Boolean(matches[a]?.exact)),
    )
  for (const c of order) {
    const role = meanings[c] && roleOf(meanings[c])
    if (role && !roles.includes(role)) {
      roles[c] = role
    }
  }

  const named = roles.map((role) => role !== 'ignore')

  const unread = (c: number) => meanings[c] === undefined
  const free = (role: Role) => !roles.includes(role)
  const has = (c: number, test: (cell: Cell) => boolean) =>
    share(columns[c]!, test) >= INFERS
  const indexes = columns.map((_, c) => c)
  for (const c of indexes.filter(unread)) {
    if (free('date') && readsAsDates(columns[c]!)) {
      roles[c] = 'date'
    } else if (free('currency') && has(c, isCurrency)) {
      roles[c] = 'currency'
    } else if (free('kind') && has(c, isKind)) {
      roles[c] = 'kind'
    }
  }
  const amounts = indexes.filter(
    (c) => unread(c) && roles[c] === 'ignore' && readsAsAmounts(columns[c]!),
  )
  if (free('amount') && free('credit') && free('debit') && amounts.length > 0) {
    const [a, b] = amounts as [number, number | undefined]
    // two columns never filled on the same row, one mostly negative, are the money in and out
    const split =
      b !== undefined &&
      body.every((row) => !filled(row[a] ?? null) || !filled(row[b] ?? null)) &&
      mostlyNegative(columns[a]!) !== mostlyNegative(columns[b]!)
    if (split) {
      const debit = mostlyNegative(columns[a]!) ? a : b
      roles[debit] = 'debit'
      roles[debit === a ? b : a] = 'credit'
    } else {
      roles[a] = 'amount'
    }
  }
  if (free('description')) {
    const texts = indexes.filter(
      (c) => unread(c) && roles[c] === 'ignore' && has(c, isText),
    )
    const length = (c: number) =>
      columns[c]!.reduce<number>((sum, cell) => sum + String(cell).length, 0) /
      columns[c]!.length
    const longest = texts.sort((a, b) => length(b) - length(a))[0]
    if (longest !== undefined) {
      roles[longest] = 'description'
    }
  }
  return { roles, named }
}

/**
 * Find the header row, the role of each column, the date order and the decimal mark of `sheet`
 *
 * Header names come first, in any of the languages of `keywords.ts`. The data decides the columns no header names, and every role a header claims has to fit the data
 */
export function analyseSheet(sheet: Sheet): Layout {
  const header = findHeader(sheet.rows)
  const body = sheet.rows
    .slice(header + 1, header + 1 + SAMPLE)
    .filter((row) => row.some(filled))
  const width = sheet.rows
    .slice(Math.max(header, 0))
    .reduce((widest, row) => Math.max(widest, row.length), 0)
  const columns = Array.from({ length: width }, (_, c) =>
    body.map((row) => row[c] ?? null).filter(filled),
  )
  const headers = header === -1 ? [] : sheet.rows[header]!
  const moneyManager = isMoneyManager(headers)
  const { roles, named } = moneyManager
    ? {
        roles: [...MONEY_MANAGER_ROLES],
        named: MONEY_MANAGER_ROLES.map(() => true),
      }
    : assignRoles(columns, headers, body)
  const indexes = columns.map((_, c) => c)

  const cellsOf = (...wanted: Role[]) =>
    columns.filter((_, c) => wanted.includes(roles[c]!)).flat()
  const dates = cellsOf('date')
  return {
    header,
    roles,
    named,
    fitting: {
      date: indexes.filter((c) => readsAsDates(columns[c]!)),
      amount: indexes.filter((c) => readsAsAmounts(columns[c]!)),
    },
    dateOrder: dates.length > 0 ? guessDateOrder(dates) : null,
    decimal: guessDecimal(cellsOf('amount', 'credit', 'debit')),
    moneyManager,
  }
}

const AMOUNT_ROLES: Role[] = ['amount', 'credit', 'debit']

/**
 * Get the roles every record needs that we could not settle from the file: no column holds it, or several columns could and no header names the one we picked
 */
export function askedRoles(layout: Layout): ('date' | 'amount')[] {
  const settled = (roles: Role[], candidates: number[]) => {
    const held = layout.roles.flatMap((role, c) =>
      roles.includes(role) ? [c] : [],
    )
    return (
      held.length > 0 &&
      (held.some((c) => layout.named[c]) ||
        candidates.every((c) => held.includes(c)))
    )
  }
  return [
    ...(settled(['date'], layout.fitting.date) ? [] : (['date'] as const)),
    ...(settled(AMOUNT_ROLES, layout.fitting.amount)
      ? []
      : (['amount'] as const)),
  ]
}

// roles several columns can hold, their texts joined
const SHARED_ROLES: Role[] = ['ignore', 'description', 'labels']

/**
 * Give `column` the role `role`, taking it off the column that held it. The amount and the pair of money in and out exclude each other
 */
export function withRole(roles: Role[], column: number, role: Role): Role[] {
  const excluded = SHARED_ROLES.includes(role)
    ? []
    : role === 'amount'
      ? AMOUNT_ROLES
      : role === 'credit' || role === 'debit'
        ? [role, 'amount']
        : [role]
  return Array.from({ length: Math.max(roles.length, column + 1) }, (_, c) => {
    if (c === column) {
      return role
    }
    const held = roles[c] ?? 'ignore'
    return excluded.includes(held) ? 'ignore' : held
  })
}

/**
 * Get the roles the data of each column of `sheet` fits, below the header row `header`. A column fits `ignore` whatever it holds
 */
export function fittingRoles(sheet: Sheet, header: number): Role[][] {
  const body = sheet.rows.slice(header + 1, header + 1 + SAMPLE)
  const width = body.reduce((widest, row) => Math.max(widest, row.length), 0)
  return Array.from({ length: width }, (_, c) => {
    const cells = body.map((row) => row[c] ?? null).filter(filled)
    const fit = (test: (cell: Cell) => boolean) =>
      share(cells, test) >= CONFIRMS
    return ROLES.filter((role) => {
      switch (role) {
        case 'ignore':
          return true
        case 'date':
          return fit(isDate)
        case 'amount':
        case 'credit':
        case 'debit':
          return fit(isAmount)
        case 'currency':
          return fit(isCurrencyName)
        case 'transfer':
          return fit(isYesNo)
        default:
          return fit(isText)
      }
    })
  })
}
