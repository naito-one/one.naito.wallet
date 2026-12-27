import { isKnownCurrency, MAX_DECIMALS } from './currencies'

/**
 * Amount as an exact decimal string, never a float. Matches the `numeric(38, 18)` columns
 */
export type Money = string

/**
 * SQL type of the amount columns, for casting a computed amount
 */
export const MONEY_TYPE = 'numeric(38, 18)'

/**
 * Zero, with the decimals of the amount columns
 */
export const ZERO_MONEY: Money = `0.${'0'.repeat(MAX_DECIMALS)}`

// fewer decimals are allowed, because Postgres writes an empty sum as a bare `0`
const MONEY_PATTERN = new RegExp(String.raw`^-?\d+(\.\d{1,${MAX_DECIMALS}})?$`)

/**
 * Convert an amount to its smallest unit, for exact arithmetic
 */
function toUnits(value: Money): bigint {
  const text = value.trim()
  if (!MONEY_PATTERN.test(text)) {
    throw new Error(
      `Not an amount with at most ${MAX_DECIMALS} decimals: ${value}`,
    )
  }
  const negative = text.startsWith('-')
  const [whole, decimals = ''] = (negative ? text.slice(1) : text).split('.')
  const units = BigInt(whole + decimals.padEnd(MAX_DECIMALS, '0'))
  return negative ? -units : units
}

function fromUnits(units: bigint): Money {
  const negative = units < 0n
  const digits = (negative ? -units : units)
    .toString()
    .padStart(MAX_DECIMALS + 1, '0')
  const whole = digits.slice(0, -MAX_DECIMALS)
  const decimals = digits.slice(-MAX_DECIMALS)
  return `${negative ? '-' : ''}${whole}.${decimals}`
}

/**
 * Divide `units` by `divisor`, rounding a half away from zero
 */
function divideRounded(units: bigint, divisor: bigint): bigint {
  const negative = units < 0n !== divisor < 0n
  const left = units < 0n ? -units : units
  const right = divisor < 0n ? -divisor : divisor
  const rounded = (left * 2n + right) / (right * 2n)
  return negative ? -rounded : rounded
}

/**
 * Add two amounts exactly
 */
export function addMoney(a: Money, b: Money): Money {
  return fromUnits(toUnits(a) + toUnits(b))
}

/**
 * Subtract `b` from `a` exactly
 */
export function subtractMoney(a: Money, b: Money): Money {
  return fromUnits(toUnits(a) - toUnits(b))
}

/**
 * Divide an amount by a count, rounded to the decimals of the amount columns
 *
 * Only used for averages, so the remainder is dropped. Dividing by zero returns zero
 */
export function divideMoney(value: Money, by: number): Money {
  if (!Number.isFinite(by) || by === 0) {
    return ZERO_MONEY
  }
  // a count has few decimals, so a million keeps it exact
  return fromUnits(
    divideRounded(
      toUnits(value) * 1_000_000n,
      BigInt(Math.round(by * 1_000_000)),
    ),
  )
}

/**
 * Returns true if the amount is zero, however many decimals it has
 */
export function isZeroMoney(value: Money): boolean {
  return toUnits(value) === 0n
}

/**
 * Get the sign of an amount, as 1, -1 or 0. Exact even for the smallest amount
 */
export function moneySign(value: Money): -1 | 0 | 1 {
  const units = toUnits(value)
  if (units === 0n) {
    return 0
  }
  return units < 0n ? -1 : 1
}

/**
 * Write a number as a plain decimal, without an exponent
 *
 * `String` gives the shortest digits that read back as the same number, so we keep no float noise
 */
export function plainDecimal(value: number): string {
  const [digits = '', exponentText] = String(value).split('e')
  const exponent = Number(exponentText ?? 0)
  if (exponent === 0) {
    return digits
  }
  const negative = digits.startsWith('-')
  const [whole = '', decimals = ''] = (
    negative ? digits.slice(1) : digits
  ).split('.')
  const point = whole.length + exponent
  const all = whole + decimals
  const plain =
    point <= 0
      ? `0.${'0'.repeat(-point)}${all}`
      : point >= all.length
        ? all.padEnd(point, '0')
        : `${all.slice(0, point)}.${all.slice(point)}`
  return `${negative ? '-' : ''}${plain}`
}

/**
 * Read a number the user typed or pasted, with a dot or a comma as decimal mark
 *
 * When the text holds both marks, the last one is the decimal mark and the other separates thousands. A mark written several times separates thousands too. Spaces and apostrophes, which some languages separate thousands with, are dropped
 *
 * @returns the number as plain decimal text, such as `-1234.5`, or null if the text isn't a number
 */
export function readDecimal(text: string): string | null {
  let plain = text.replace(/[\s'’]/g, '')
  // a number field accepts an exponent, such as 1e5
  if (/e/i.test(plain)) {
    const number = Number(plain)
    return Number.isFinite(number) ? plainDecimal(number) : null
  }
  const mark = plain.lastIndexOf('.') > plain.lastIndexOf(',') ? '.' : ','
  plain = plain.replaceAll(mark === '.' ? ',' : '.', '')
  plain =
    plain.split(mark).length > 2
      ? plain.replaceAll(mark, '')
      : plain.replace(mark, '.')
  // the user may still be typing, such as `-` or `12.`
  plain = plain
    .replace(/^\+/, '')
    .replace(/^(-?)\./, '$10.')
    .replace(/\.$/, '')
  return /^-?\d+(\.\d+)?$/.test(plain) ? plain : null
}

// a number after an operator can have a sign of its own, such as 5*-3
const CALCULATION = /^[-+]?[\d.,'’]+([-+*/][-+]?[\d.,'’]+)*$/
const CALCULATION_STEP = /([-+*/]?)([-+]?[\d.,'’]+)/g

/**
 * Read an amount the user typed, as a number or as a calculation such as `4.5+12` or `12/3`
 *
 * Multiplications and divisions come first. An operator at the end is ignored, since the user is still typing
 *
 * @returns the result as plain decimal text, or null if the text is neither, or divides by zero
 */
export function readAmount(text: string): string | null {
  const number = readDecimal(text)
  if (number !== null) {
    return number
  }
  const calculation = text
    .replace(/\s/g, '')
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replace(/[-+*/]$/, '')
  if (!CALCULATION.test(calculation)) {
    return null
  }
  const one = toUnits('1')
  // fractions, so 10/3*3 is exactly 10
  let sum = { top: 0n, bottom: 1n }
  let term = { top: 0n, bottom: 1n }
  const addTerm = () => {
    sum = {
      top: sum.top * term.bottom + term.top * sum.bottom,
      bottom: sum.bottom * term.bottom,
    }
  }
  for (const [, operator, typed] of calculation.matchAll(CALCULATION_STEP)) {
    const plain = readDecimal(typed!)
    if (plain === null) {
      return null
    }
    const units = toUnits(toMoney(plain))
    if (operator === '*') {
      term = { top: term.top * units, bottom: term.bottom * one }
    } else if (operator === '/') {
      if (units === 0n) {
        return null
      }
      term = { top: term.top * one, bottom: term.bottom * units }
    } else {
      addTerm()
      term = { top: operator === '-' ? -units : units, bottom: one }
    }
  }
  addTerm()
  return moneyText(fromUnits(divideRounded(sum.top * one, sum.bottom)))
}

/**
 * Read an amount to store, rounded to `decimals` when it has more
 *
 * @param value Text the user typed (see `readDecimal`), a cell of a file, or a computed number
 * @param decimals Decimals of the amount's currency. Defaults to every decimal the columns hold
 */
export function toMoney(
  value: number | string,
  decimals: number = MAX_DECIMALS,
): Money {
  const text = readDecimal(String(value))
  if (text === null) {
    throw new Error(`Not an amount: ${value}`)
  }
  const [, given = ''] = text.split('.')
  if (given.length <= decimals) {
    return text
  }
  const negative = text.startsWith('-')
  const [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.')
  const kept = BigInt(whole + fraction.slice(0, decimals))
  const rounded = Number(fraction[decimals]) >= 5 ? kept + 1n : kept
  const digits = rounded.toString().padStart(decimals + 1, '0')
  const result =
    decimals === 0
      ? digits
      : `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`
  return negative && rounded !== 0n ? `-${result}` : result
}

/**
 * Get the result of a calculation the user typed, to show next to the field. Rounded to `decimals`, like the amount we store
 *
 * @returns null if the text is a single number, or can't be read
 */
export function calculationResult(
  text: string,
  decimals?: number,
): string | null {
  const result = readDecimal(text) === null ? readAmount(text) : null
  return result === null ? null : moneyText(toMoney(result, decimals))
}

/**
 * Count the decimals of an amount, without its trailing zeros
 */
export function moneyDecimals(value: Money): number {
  const [, decimals = ''] = value.split('.')
  return decimals.replace(/0+$/, '').length
}

/**
 * Write an amount without trailing zeros, to show it in a field
 */
export function moneyText(value: Money): string {
  return value.includes('.') ? value.replace(/\.?0+$/, '') : value
}

/**
 * Negate an amount
 */
export function negateMoney(value: Money): Money {
  return value.startsWith('-') ? value.slice(1) : `-${value}`
}

/**
 * Convert an amount to a number, for display and for arithmetic that tolerates float rounding
 *
 * Never store the result. Use `toMoney` for that
 */
export function moneyToNumber(value: Money | null | undefined): number {
  return value ? parseFloat(value) : 0
}

// creating a formatter is slow, and a list formats hundreds of amounts
const formats = new Map<string, Intl.NumberFormat>()

function numberFormat(
  locale: string,
  currency: string,
  decimals: number,
): Intl.NumberFormat {
  const key = `${locale}|${currency}|${decimals}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      // an amount that rounds to zero shows no minus sign
      signDisplay: 'negative',
      ...(isKnownCurrency(currency) ? { style: 'currency', currency } : {}),
    })
    formats.set(key, format)
  }
  return format
}

/**
 * Format an amount in its currency, with exactly `decimals` decimals
 *
 * The browser formats a currency it knows. Any other currency is written after the amount
 *
 * @param locale BCP 47 tag
 */
export function formatMoney(
  value: Money | number | null | undefined,
  currency: string,
  decimals: number,
  locale: string,
): string {
  // the browser formats a decimal string exactly, where a number would lose digits
  const amount = (value ?? 0) as number | Intl.StringNumericLiteral
  const formatted = numberFormat(locale, currency, decimals).format(amount)
  return isKnownCurrency(currency) ? formatted : `${formatted} ${currency}`
}

/**
 * Text colours of an amount that adds to the user's money and of one that takes from it
 */
export const moneyColors = {
  positive: 'text-green-700 dark:text-green-400',
  negative: 'text-red-700 dark:text-red-400',
}

export const moneyBgColors = {
  positive: 'bg-green-600 dark:bg-green-500',
  negative: 'bg-red-600 dark:bg-red-500',
}
