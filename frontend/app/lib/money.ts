/**
 * Amount as an exact decimal string, never a float. Matches the `numeric(19, 4)` columns
 */
export type Money = string

// the column keeps 4, so a future currency with more minor units needs no migration
const USER_DECIMALS = 2

// the scale of the `numeric(19, 4)` columns
const MONEY_DECIMALS = 4

/**
 * Zero, with the decimals of the amount columns
 */
export const ZERO_MONEY: Money = '0.0000'

// fewer decimals are allowed, because Postgres writes an empty sum as a bare `0`
const MONEY_PATTERN = /^-?\d+(\.\d{1,4})?$/

/**
 * Convert an amount to hundredths of a cent, for exact arithmetic
 */
function toUnits(value: Money): bigint {
  const text = value.trim()
  if (!MONEY_PATTERN.test(text)) {
    throw new Error(
      `Not an amount with at most ${MONEY_DECIMALS} decimals: ${value}`,
    )
  }
  const negative = text.startsWith('-')
  const [whole, decimals = ''] = (negative ? text.slice(1) : text).split('.')
  const units = BigInt(whole + decimals.padEnd(MONEY_DECIMALS, '0'))
  return negative ? -units : units
}

function fromUnits(units: bigint): Money {
  const negative = units < 0n
  const digits = (negative ? -units : units)
    .toString()
    .padStart(MONEY_DECIMALS + 1, '0')
  const whole = digits.slice(0, -MONEY_DECIMALS)
  const decimals = digits.slice(-MONEY_DECIMALS)
  return `${negative ? '-' : ''}${whole}.${decimals}`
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
 * Divide an amount by a count, rounded to a hundredth of a cent
 *
 * Only used for averages, so the remainder is dropped. Dividing by zero returns zero
 */
export function divideMoney(value: Money, by: number): Money {
  if (!Number.isFinite(by) || by === 0) {
    return ZERO_MONEY
  }
  const units = toUnits(value)
  // bigint division truncates, so we round half away from zero by hand
  const divisor = BigInt(Math.round(by * 1_000_000))
  const scaled = units * 1_000_000n
  const negative = scaled < 0n !== divisor < 0n
  const left = scaled < 0n ? -scaled : scaled
  const right = divisor < 0n ? -divisor : divisor
  const rounded = (left * 2n + right) / (right * 2n)
  return fromUnits(negative ? -rounded : rounded)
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
 * Round an amount the user entered to `USER_DECIMALS`
 */
export function toMoney(value: number | string): Money {
  const amount = typeof value === 'number' ? value : parseFloat(value)
  if (!Number.isFinite(amount)) {
    throw new Error(`Not an amount: ${value}`)
  }
  return amount.toFixed(USER_DECIMALS)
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

/**
 * Format an amount in its currency, in the user's locale
 *
 * @param locale BCP 47 tag
 */
export function formatMoney(
  value: Money | number | null | undefined,
  currency: string,
  locale: string,
): string {
  const amount = typeof value === 'number' ? value : moneyToNumber(value)
  // TODO: let the user pick a number locale separate from the interface language
  return amount.toLocaleString(locale, { style: 'currency', currency })
}
