import { moneyText, plainDecimal, toMoney, type Money } from './money'

// significant digits of a rate, stored or computed. Hides float noise such as 0.9399999999999999, and keeps a rate from growing digits each time the main currency changes
const RATE_DIGITS = 12

/**
 * Get the rate converting an amount from an account at rate `from` to an account at rate `to`. See `accounts.rate`
 */
export function rateBetween(from: string, to: string): number {
  return roundRate(Number(from) / Number(to))
}

/**
 * Write a rate to store, with `RATE_DIGITS` significant digits
 */
export function toRate(rate: number): string {
  return plainDecimal(roundRate(rate))
}

/**
 * Convert an amount from an account at rate `from` to an account at rate `to`
 *
 * Computed with floats. Only use it for display, or for amounts the user can correct
 */
export function convertMoney(value: Money, from: string, to: string): Money {
  if (from === to) {
    return value
  }
  return toMoney((Number(value) * Number(from)) / Number(to))
}

/**
 * Get the rate an account converts to the main currency at. See `accounts.rate`
 *
 * An account in the main currency always converts at the main currency's rate. Changing the main currency only updates the accounts this device holds, so an account synced later can still hold its old rate
 */
export function rateInMain(
  account: { currency: string; rate: string },
  main: { currency: string; rate: string },
): string {
  return account.currency === main.currency ? main.rate : account.rate
}

/**
 * Most decimals a rate field shows
 */
export const RATE_FIELD_DECIMALS = 9

/**
 * Write a rate for a field, rounded to `RATE_FIELD_DECIMALS`
 */
export function rateText(rate: number | string): string {
  return moneyText(toMoney(rate, RATE_FIELD_DECIMALS))
}

/**
 * Round a rate to `RATE_DIGITS` significant digits
 */
export function roundRate(rate: number): number {
  return Number(rate.toPrecision(RATE_DIGITS))
}

/**
 * Field of a transfer between accounts of different currencies
 */
export type TransferField = 'amount' | 'toAmount' | 'rate'

/**
 * Amounts of a transfer between accounts of different currencies, and the rate between them
 */
export interface TransferAmounts {
  /**
   * Amount on the account the form is open on
   */
  amount: number | null
  /**
   * Amount on the other account
   */
  toAmount: number | null
  /**
   * `toAmount` for one unit of `amount`
   */
  rate: number | null
  /**
   * The three fields, from the one the user changed longest ago to the latest. We compute the first one
   */
  edited: TransferField[]
}

/**
 * Apply what the user typed in one field of a transfer, and compute the field the user changed longest ago
 *
 * An emptied field is computed again on the next change. A computed amount is rounded to the decimals of its currency
 */
export function editTransfer(
  fields: TransferAmounts,
  field: TransferField,
  value: number | null,
  decimals: { amount: number; toAmount: number },
): TransferAmounts {
  const others = fields.edited.filter((one) => one !== field)
  const next = {
    ...fields,
    [field]: value,
    edited: value === null ? [field, ...others] : [...others, field],
  }
  if (value === null) {
    return next
  }
  const { amount, toAmount, rate } = next
  const computed = next.edited[0]
  if (computed === 'rate') {
    next.rate = amount && toAmount !== null ? toAmount / amount : rate
  } else if (computed === 'toAmount') {
    next.toAmount =
      amount !== null && rate
        ? Number(toMoney(amount * rate, decimals.toAmount))
        : null
  } else {
    next.amount =
      toAmount !== null && rate
        ? Number(toMoney(toAmount / rate, decimals.amount))
        : null
  }
  return next
}
