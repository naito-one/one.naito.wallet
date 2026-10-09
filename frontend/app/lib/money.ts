/**
 * An amount as the database holds it: an exact decimal string, never a float
 *
 * The `numeric(19, 4)` columns of `records` and `planned` come back as strings, which is what keeps a total exact however many records it sums (docs/architecture.md)
 */
export type Money = string

// what the user enters and reads. the column keeps 4 so a future currency with more minor units needs no migration
const USER_DECIMALS = 2

// the scale of the `numeric(19, 4)` columns, which is how exact an amount can be
const MONEY_DECIMALS = 4

/**
 * Zero, with the decimals the amount columns hold
 */
export const ZERO_MONEY: Money = '0.0000'

// an optional sign, at least one digit, and at most as many decimals as the column holds. Postgres writes a sum of nothing as a bare `0`, so fewer decimals than the column's scale are acceptable
const MONEY_PATTERN = /^-?\d+(\.\d{1,4})?$/

/**
 * An amount as the number of hundredths of a cent it is worth, which is what makes arithmetic on it exact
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
 * Add two amounts exactly, which float arithmetic on them would not be
 */
export function addMoney(a: Money, b: Money): Money {
  return fromUnits(toUnits(a) + toUnits(b))
}

/**
 * Subtract `b` from `a` exactly, which float arithmetic on them would not be
 */
export function subtractMoney(a: Money, b: Money): Money {
  return fromUnits(toUnits(a) - toUnits(b))
}

/**
 * Whether an amount is worth nothing, however many decimals it is written with
 */
export function isZeroMoney(value: Money): boolean {
  return toUnits(value) === 0n
}

/**
 * Which side of zero an amount is on, as 1, -1 or 0
 *
 * Read off the decimal string rather than off a float it was converted to, so the smallest amount the column can hold still has a side
 */
export function moneySign(value: Money): -1 | 0 | 1 {
  const units = toUnits(value)
  if (units === 0n) {
    return 0
  }
  return units < 0n ? -1 : 1
}

/**
 * Round an amount the user entered to the decimals the interface works in, as an exact decimal string
 */
export function toMoney(value: number | string): Money {
  const amount = typeof value === 'number' ? value : parseFloat(value)
  if (!Number.isFinite(amount)) {
    throw new Error(`Not an amount: ${value}`)
  }
  return amount.toFixed(USER_DECIMALS)
}

/**
 * Negate an amount, keeping it an exact decimal string
 */
export function negateMoney(value: Money): Money {
  return value.startsWith('-') ? value.slice(1) : `-${value}`
}

/**
 * An amount as a number, for display and for arithmetic that tolerates float rounding
 *
 * Never use this to build an amount to store: round the user's input with `toMoney` instead
 */
export function moneyToNumber(value: Money | null | undefined): number {
  return value ? parseFloat(value) : 0
}

/**
 * Format an amount in its currency, in the user's locale
 *
 * @param locale A BCP 47 tag, which the interface locale is
 */
export function formatMoney(
  value: Money | number | null | undefined,
  currency: string,
  locale: string,
): string {
  const amount = typeof value === 'number' ? value : moneyToNumber(value)
  // TODO: let the user pick a number locale of their own, the way wallet-spa did, since the language they read the interface in is not always the one they write numbers in
  return amount.toLocaleString(locale, { style: 'currency', currency })
}
