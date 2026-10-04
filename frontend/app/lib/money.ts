/**
 * An amount as the database holds it: an exact decimal string, never a float
 *
 * The `numeric(19, 4)` columns of `records` and `planned` come back as strings, which is what keeps a total exact however many records it sums (docs/architecture.md)
 */
export type Money = string

// what the user enters and reads. the column keeps 4 so a future currency with more minor units needs no migration
const USER_DECIMALS = 2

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
