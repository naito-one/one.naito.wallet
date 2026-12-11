/**
 * Currencies the picker lists. Any other text is a valid currency too, see `parseCurrency`
 */
export const CURRENCIES = [
  // countries of about 5 million people or more where one of our languages is official or the usual second language. Smaller countries only when their economy is large
  'AED',
  'ARS',
  'AUD',
  'AZN',
  'BHD',
  'BIF',
  'BOB',
  'BYN',
  'CAD',
  'CDF',
  'CHF',
  'CLP',
  'CNY',
  'COP',
  'CRC',
  'CUP',
  'DOP',
  'DZD',
  'EGP',
  'EUR',
  'GBP',
  'GHS',
  'GNF',
  'GTQ',
  'HKD',
  'HNL',
  'HTG',
  'ILS',
  'INR',
  'IQD',
  'JOD',
  'JPY',
  'KES',
  'KGS',
  'KWD',
  'KZT',
  'LBP',
  'LRD',
  'LYD',
  'MAD',
  'MGA',
  'MOP',
  'MRU',
  'MWK',
  'MXN',
  'MYR',
  'NGN',
  'NIO',
  'NZD',
  'OMR',
  'PEN',
  'PGK',
  'PHP',
  'PKR',
  'PYG',
  'QAR',
  'RUB',
  'RWF',
  'SAR',
  'SDG',
  'SGD',
  'SLE',
  'SSP',
  'SYP',
  'TJS',
  'TND',
  'TWD',
  'TZS',
  'UAH',
  'UGX',
  'USD',
  'UYU',
  'UZS',
  'VES',
  'XAF',
  'XOF',
  'YER',
  'ZAR',
  'ZMW',
] as const

/**
 * Default currency for new wallets and accounts
 */
export const DEFAULT_CURRENCY: (typeof CURRENCIES)[number] = 'CHF'

/**
 * Most characters a currency can have
 */
export const MAX_CURRENCY_LENGTH = 10

/**
 * Most decimals a currency can show. The amount columns hold as many
 */
export const MAX_DECIMALS = 18

// the browser's list, which is longer than ours
let known: Set<string> | undefined

/**
 * Returns true if the browser knows `currency`, so it can format amounts in it
 */
export function isKnownCurrency(currency: string): boolean {
  known ??= new Set(Intl.supportedValuesOf('currency'))
  return known.has(currency)
}

/**
 * Read a currency the user typed or a file holds
 *
 * A case-insensitive match is written like the currency it matches, from `used` first, then from the browser's list
 *
 * @param used Currencies the wallet already uses
 * @returns null if the text is empty or longer than `MAX_CURRENCY_LENGTH`
 */
export function parseCurrency(text: string, used: string[]): string | null {
  const trimmed = text.trim()
  if (trimmed === '' || [...trimmed].length > MAX_CURRENCY_LENGTH) {
    return null
  }
  const upper = trimmed.toUpperCase()
  return (
    used.find((currency) => currency.toUpperCase() === upper) ??
    (isKnownCurrency(upper) ? upper : trimmed)
  )
}

/**
 * Get the decimals the browser uses for `currency`, or 2 if it doesn't know it
 */
export function standardDecimals(currency: string): number {
  if (!isKnownCurrency(currency)) {
    return 2
  }
  return (
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
  )
}

/**
 * Get the decimals the forms give `currency`: the browser's for a currency it knows, otherwise the ones the wallet stores for it
 *
 * @param stored Decimals the wallet's rows hold for `currency`, if any
 */
export function currencyDecimals(
  currency: string,
  stored: number | undefined,
): number {
  return isKnownCurrency(currency) ? standardDecimals(currency) : (stored ?? 2)
}

// one of our currencies writes each of these symbols, in short form, in English
let symbols: Map<string, string | null> | undefined

/**
 * Get the currency written with `symbol`, such as EUR for €
 *
 * @returns null when several of our currencies write it, such as $. A symbol none of them write is its own currency, such as ₿
 */
export function symbolCurrency(symbol: string): string | null {
  if (!symbols) {
    symbols = new Map()
    for (const currency of CURRENCIES) {
      const written = new Intl.NumberFormat('en', {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
      })
        .formatToParts(1)
        .find((part) => part.type === 'currency')!.value
      symbols.set(written, symbols.has(written) ? null : currency)
    }
  }
  const found = symbols.get(symbol)
  return found === undefined ? parseCurrency(symbol, []) : found
}
