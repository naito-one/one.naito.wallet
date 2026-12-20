import { parseCurrency, symbolCurrency } from '../../currencies'
import { toMoney, type Money } from '../../money'

/**
 * Content of a spreadsheet cell. Date cells are read as text, see `serialToText`
 */
export type Cell = string | number | null

export type DecimalMark = '.' | ','

/**
 * Order of the day, month and year in a date written with numbers only
 */
export type DateOrder = 'dmy' | 'mdy' | 'ymd'

// \s covers the no-break and thin spaces. Spaces and apostrophes only ever group thousands
const GROUPING = /[\s'’]/g

const MINUS = /^[-−]|[-−]$/

// a currency symbol, a three-letter code or the Swiss "Fr." at either end of an amount
const LEADING_CURRENCY = /^(?:\p{Sc}|[A-Za-z]{3}\b|Fr\.)\s*/u
const TRAILING_CURRENCY = /\s*(?:\p{Sc}|\b[A-Za-z]{3}|Fr\.)$/u

/**
 * Split `text` into its sign and its digits with their separators, dropping the currency
 *
 * @returns null if `text` holds anything but one amount
 */
function amountParts(
  text: string,
): { negative: boolean; digits: string } | null {
  let rest = text.trim()
  let negative = false
  if (/^\(.*\)$/.test(rest)) {
    negative = true
    rest = rest.slice(1, -1).trim()
  }
  let previous
  while (previous !== rest) {
    previous = rest
    if (MINUS.test(rest)) {
      negative = true
    }
    rest = rest
      .replace(MINUS, '')
      .replace(/^\+/, '')
      .replace(LEADING_CURRENCY, '')
      .replace(TRAILING_CURRENCY, '')
      .trim()
  }
  if (!/^\d[\d.,\s'’]*$/.test(rest)) {
    return null
  }
  return { negative, digits: rest.replace(GROUPING, '') }
}

// a currency written in an amount: the Swiss "Fr.", a symbol or a three-letter code
const CURRENCY_MARK = /Fr\.|\p{Sc}|\b[A-Za-z]{3}\b/u

/**
 * Get the currency written in an amount, such as CHF in "CHF -4.50"
 *
 * @returns null if the cell names none, or names one several currencies share, such as $
 */
export function amountCurrency(cell: Cell): string | null {
  const mark = typeof cell === 'string' ? cell.match(CURRENCY_MARK)?.[0] : null
  if (!mark) {
    return null
  }
  if (mark === 'Fr.') {
    return 'CHF'
  }
  return /^\p{Sc}$/u.test(mark) ? symbolCurrency(mark) : parseCurrency(mark, [])
}

/**
 * Read the amount in `cell`, with every decimal it has
 *
 * @param decimal Decimal mark of a text cell. Number cells need none
 * @returns null if the cell holds no amount
 */
export function parseAmount(cell: Cell, decimal: DecimalMark): Money | null {
  if (typeof cell === 'number') {
    return Number.isFinite(cell) ? toMoney(cell) : null
  }
  const parts = cell ? amountParts(cell) : null
  if (!parts) {
    return null
  }
  const grouping = decimal === '.' ? ',' : '.'
  // a grouping mark sits before every three digits, so "1.20" doesn't read as 120 with a decimal comma
  const shape = new RegExp(
    String.raw`^\d+(?:[${grouping}]\d{3})*(?:[${decimal}]\d+)?$`,
  )
  if (!shape.test(parts.digits)) {
    return null
  }
  const plain = parts.digits.replaceAll(grouping, '').replace(decimal, '.')
  return toMoney(`${parts.negative ? '-' : ''}${plain}`)
}

/**
 * Guess the decimal mark of the amounts in `cells`
 *
 * @returns null if every mark is followed by exactly three digits. Such amounts read either way
 */
export function guessDecimal(cells: Cell[]): DecimalMark | null {
  const votes = { '.': 0, ',': 0 }
  let ambiguous = false
  for (const cell of cells) {
    const digits = typeof cell === 'string' ? amountParts(cell)?.digits : null
    const marks = digits?.match(/[.,]/g)
    if (!digits || !marks) {
      continue
    }
    const last = marks.at(-1) as DecimalMark
    const other = last === '.' ? ',' : '.'
    if (marks.includes(other)) {
      votes[last]++
    } else if (marks.length > 1) {
      votes[other]++
    } else if (/[.,]\d{3}$/.test(digits)) {
      ambiguous = true
    } else {
      votes[last]++
    }
  }
  if (votes['.'] === votes[',']) {
    return ambiguous ? null : '.'
  }
  return votes['.'] > votes[','] ? '.' : ','
}

// in the languages of `keywords.ts`. A month matches when its name starts with the text, so abbreviations need no list of their own
const MONTHS = [
  'january february march april may june july august september october november december',
  'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
  'januar februar märz april mai juni juli august september oktober november dezember',
  'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre',
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
  'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro',
  'januari februari maart april mei juni juli augustus september oktober november december',
  'januari februari mars april maj juni juli augusti september oktober november december',
  'styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień',
].map((names) => names.split(' ').map(fold))

/**
 * Lowercase `text` and drop its accents, so names compare as typed on any keyboard
 */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * Get the month named or abbreviated by `name`, from 1
 *
 * @returns null if no month or several months start with `name`
 */
function monthNamed(name: string): number | null {
  const prefix = fold(name)
  if (prefix.length < 3) {
    return null
  }
  const months = new Set<number>()
  for (const names of MONTHS) {
    names.forEach((month, i) => month.startsWith(prefix) && months.add(i + 1))
  }
  return months.size === 1 ? [...months][0]! : null
}

// with a time zone, either Z or an offset like +01:00, the date is an exact moment rather than a local time
const TIME = String.raw`(?:[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:\s*(?:(Z)|([+-])(\d{2}):?(\d{2})?))?)?`
const YEAR_FIRST = new RegExp(
  String.raw`^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${TIME}$`,
)
const NUMBERS = new RegExp(
  String.raw`^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})${TIME}$`,
)
const DAY_NAME = /^(\d{1,2})\.?\s+(\p{L}+)\.?\s+(\d{4})$/u
const NAME_DAY = /^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})$/u

function fullYear(year: string): number {
  if (year.length === 4) {
    return Number(year)
  }
  return Number(year) + (Number(year) < 70 ? 2000 : 1900)
}

/**
 * Build the date from these parts. It is in local time unless the parts include a time zone
 *
 * @param time Hours, minutes and seconds, then the time zone: `Z`, or the sign, hours and minutes of an offset
 * @returns null if the date does not exist, such as February 31st
 */
function localDate(
  year: number,
  month: number,
  day: number,
  time: (string | undefined)[] = [],
): Date | null {
  const [
    hours = 0,
    minutes = 0,
    seconds = 0,
    ,
    ,
    zoneHours = 0,
    zoneMinutes = 0,
  ] = time.map((part) => Number(part ?? 0))
  const [, , , utc, sign] = time
  const exists =
    month >= 1 &&
    month <= 12 &&
    new Date(Date.UTC(year, month - 1, day)).getUTCDate() === day &&
    hours < 24 &&
    minutes < 60 &&
    seconds < 60 &&
    zoneHours <= 14 &&
    zoneMinutes < 60
  if (!exists) {
    return null
  }
  if (!utc && !sign) {
    // a time skipped by daylight saving time moves to the next hour
    return new Date(year, month - 1, day, hours, minutes, seconds)
  }
  const offset = (sign === '-' ? -1 : 1) * (zoneHours * 60 + zoneMinutes)
  return new Date(
    Date.UTC(year, month - 1, day, hours, minutes - offset, seconds),
  )
}

/**
 * Read the date and time in `cell`. It is in local time unless the cell gives a time zone
 *
 * @param order Order of a date written with numbers only. A year written first always reads as year, month, day
 * @returns null if the cell holds no date, or a date that does not exist
 */
export function parseDate(cell: Cell, order: DateOrder): Date | null {
  if (typeof cell !== 'string') {
    return null
  }
  const text = cell.trim()
  let match = YEAR_FIRST.exec(text)
  if (match) {
    const [, year, month, day, ...time] = match
    return localDate(Number(year), Number(month), Number(day), time)
  }
  match = NUMBERS.exec(text)
  if (match) {
    const [, first, second, year, ...time] = match
    const [day, month] = order === 'mdy' ? [second, first] : [first, second]
    return localDate(fullYear(year!), Number(month), Number(day), time)
  }
  match = DAY_NAME.exec(text)
  if (match) {
    const month = monthNamed(match[2]!)
    return month ? localDate(Number(match[3]), month, Number(match[1])) : null
  }
  match = NAME_DAY.exec(text)
  if (match) {
    const month = monthNamed(match[1]!)
    return month ? localDate(Number(match[3]), month, Number(match[2])) : null
  }
  return null
}

/**
 * Guess the order of the dates written with numbers only in `cells`
 *
 * @returns null if no date tells the day from the month, or the dates disagree
 */
export function guessDateOrder(cells: Cell[]): DateOrder | null {
  let dmy = false
  let mdy = false
  let ambiguous = false
  for (const cell of cells) {
    const match = typeof cell === 'string' ? NUMBERS.exec(cell.trim()) : null
    if (!match) {
      continue
    }
    const [first, second] = [Number(match[1]), Number(match[2])]
    if (first > 12) {
      dmy = true
    } else if (second > 12) {
      mdy = true
    } else if (first !== second) {
      ambiguous = true
    }
  }
  if (dmy && mdy) {
    return null
  }
  if (dmy || mdy) {
    return dmy ? 'dmy' : 'mdy'
  }
  return ambiguous ? null : 'ymd'
}

const DAY = 24 * 60 * 60 * 1000

/**
 * Write the date of a spreadsheet date cell as `YYYY-MM-DD`, with ` HH:MM` if it has a time
 *
 * A serial counts days on the calendar, without a time zone. Letting a library turn it into a `Date` would shift the day by the local offset
 *
 * @param date1904 True if the workbook counts days from 1904, as old Mac spreadsheets do
 */
export function serialToText(serial: number, date1904: boolean): string {
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)
  const minutes = Math.round(serial * 24 * 60)
  const date = new Date(epoch + minutes * 60 * 1000)
  const text = date.toISOString()
  return minutes % (DAY / 60_000) === 0
    ? text.slice(0, 10)
    : `${text.slice(0, 10)} ${text.slice(11, 16)}`
}
