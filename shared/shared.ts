import { DateTime, Duration } from 'luxon'
import { getTableColumns, SQL, sql } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'

/**
 * Wait `ms` milliseconds then resolve
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Returns true if the string is a UUID, in any version
 *
 * Postgres and PGlite throw on a `uuid` comparison against anything else, so check untrusted ids with this first
 */
export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}

/**
 * Build the `set` object for Drizzle's `.onConflictDoUpdate({ target, set })`
 *
 * Each column is set to `excluded.<column>`. In an upsert, that is the value from the row we tried to insert
 *
 * @param columns Columns to include. Defaults to every column of `table`
 */
export const buildConflictUpdateColumns = <
  T extends PgTable,
  Q extends keyof T['_']['columns'],
>(
  table: T,
  columns?: Q[],
) => {
  const cls = getTableColumns(table)

  const all = columns ? columns : (Object.keys(cls) as Q[])

  return all.reduce(
    (acc, column) => {
      const colName = cls[column]!.name
      acc[column] = sql.raw(`excluded.${colName}`)

      return acc
    },
    {} as Record<Q, SQL>,
  )
}

/**
 * Length of a user's salt in bytes (docs/security-whitepaper.md, Section 5.2)
 */
export const SALT_LENGTH = 32

/**
 * How far in the future a date sent by a client may be, in ms
 *
 * The server checks it on an incoming `op_time` (docs/security-whitepaper.md, Section 6.2). Both sides check it on a grant's `granted_at` (docs/security-whitepaper.md, Section 8.1)
 */
export const MAX_CLOCK_SKEW = Duration.fromObject({ minutes: 5 }).toMillis()

/**
 * Size in bytes of the JSON of a sync message from which both sides deflate it
 */
export const DEFLATE_FROM = 1024

/**
 * Codes the server refuses a row with when it will never accept that version of the row
 *
 * The client deletes the row and the server sends its own version with the acknowledgement. A row refused with another code, such as `unavailable` or `out_of_range`, stays queued
 */
export const FINAL_REFUSALS: ReadonlyArray<string> = [
  'permission_denied',
  'invalid_argument',
]

/**
 * Errors the frontend shows the user, each translated under `errors.<key>` in its locale files
 *
 * The backend sends one as `details.i18n` of an `APIError`. Only errors a user can cause get one, so a bug shows a generic message
 */
export const ERROR_KEYS = [
  'usernameTaken',
  'wrongCredentials',
  'userNotFound',
  'rotationHeldElsewhere',
  'wrongPassword',
  'greetingIntroducesYou',
  'greetingKeysMismatch',
  'publishedKeysInvalid',
  'peerKeysChanged',
  'paymentRequired',
  'proofCodeMalformed',
  'proofCodeTaken',
  'tooManyRequests',
  'registrationClosed',
  'inviteInvalid',
  'depositPaying',
  'network',
  'unknown',
] as const

export type ErrorKey = (typeof ERROR_KEYS)[number]

/**
 * Price of one month, in centimes
 */
export const MONTHLY_PRICE = 300

/**
 * Smallest payment we take through PostFinance, in centimes, which keeps its fees under control
 */
export const POSTFINANCE_MINIMUM = 600

/**
 * Intervals a recurring payment can choose, in months. Each charge costs `MONTHLY_PRICE` per month of the interval. Intervals that would charge less than `POSTFINANCE_MINIMUM` are left out
 */
export const RECURRING_INTERVALS = [3, 6, 12, 24, 36].filter(
  (months) => months * MONTHLY_PRICE >= POSTFINANCE_MINIMUM,
)

/**
 * Get the months the next charge of a recurring card deposit pays for
 *
 * That is the deposit's own interval, unless it would charge less than `POSTFINANCE_MINIMUM`, such as after a price drop. Then it is the shortest of `RECURRING_INTERVALS`
 */
export function renewalInterval(recurringInterval: number): number {
  return recurringInterval * MONTHLY_PRICE >= POSTFINANCE_MINIMUM
    ? recurringInterval
    : RECURRING_INTERVALS[0]!
}

/**
 * Latest `paidUntil` a payment can buy. Larger amounts stop on this day, so the date always fits in Postgres
 */
const LATEST_PAID_UNTIL = DateTime.fromISO('9999-12-31', { zone: 'utc' })

/**
 * Get the paid time `amount` centimes buy. Whole `MONTHLY_PRICE`s count as calendar months. The rest counts as days, at 30 days per `MONTHLY_PRICE`, rounded down
 */
export function paidTime(amount: number): Duration {
  return Duration.fromObject({
    months: Math.floor(amount / MONTHLY_PRICE),
    days: Math.floor(((amount % MONTHLY_PRICE) * 30) / MONTHLY_PRICE),
  })
}

/**
 * Get the new `paidUntil` after adding `time` and `extraDays` days to the current `paidUntil`
 *
 * We count from now if `paidUntil` has passed. We round up to the next UTC midnight, and stop at `LATEST_PAID_UNTIL`
 */
export function extendedPaidUntil(
  paidUntil: Date | null,
  time: Duration,
  extraDays: number,
): Date {
  const now = DateTime.utc()
  const from =
    paidUntil && paidUntil > now.toJSDate()
      ? DateTime.fromJSDate(paidUntil, { zone: 'utc' })
      : now
  const end = from.plus(time.plus({ days: extraDays }))
  const midnight = end.startOf('day')
  const roundedUp = midnight < end ? midnight.plus({ days: 1 }) : midnight
  // past the largest Date, Luxon gives an invalid DateTime. Its value is NaN, so the comparison fails and we return LATEST_PAID_UNTIL
  return (
    roundedUp < LATEST_PAID_UNTIL ? roundedUp : LATEST_PAID_UNTIL
  ).toJSDate()
}

/**
 * How long an account stays active after `paidUntil`, in ms. The client warns during it
 */
export const GRACE_PERIOD = Duration.fromObject({ days: 7 }).toMillis()

/**
 * Number of digits of a transaction id
 */
export const TRANSACTION_ID_LENGTH = 15

// literal unions, because Encore's parser can't read a type derived from a value in an API type
export type PaymentMethodName =
  'iban' | 'cash' | 'card' | 'twint' | 'postfinance-pay' | 'btcpay'

export type ProviderName = 'postfinance' | 'btcpay'

export const PROVIDERS: ProviderName[] = ['postfinance', 'btcpay']

export type StoreName = 'google' | 'apple'

export const STORES: StoreName[] = ['google', 'apple']

/**
 * Product id of the subscription, the same in Google Play and the App Store. On Google Play, each period it renews at is a base plan of it
 */
export const STORE_PRODUCT = 'naito_wallet'

export interface PaymentMethod {
  /**
   * The payment provider the payer pays through. Null for a method an admin credits by hand
   */
  provider: ProviderName | null
  /**
   * The PostFinance Checkout payment method, the same in every space. Null for a method PostFinance doesn't handle
   */
  postfinance: number | null
  /**
   * True if the method can pay again at an interval, like a standing order or a charged token
   */
  recurring: boolean
}

export const PAYMENT_METHODS: Record<PaymentMethodName, PaymentMethod> = {
  iban: { provider: null, postfinance: null, recurring: true },
  cash: { provider: null, postfinance: null, recurring: false },
  // Visa and Mastercard, the user picks one on the PostFinance payment page
  card: {
    provider: 'postfinance',
    postfinance: 1457546097597,
    recurring: true,
  },
  // their tokens can't be charged, PostFinance answers "No applicable connector"
  twint: {
    provider: 'postfinance',
    postfinance: 1457546097639,
    recurring: false,
  },
  'postfinance-pay': {
    provider: 'postfinance',
    postfinance: 1689233132073,
    recurring: false,
  },
  btcpay: { provider: 'btcpay', postfinance: null, recurring: false },
}

/**
 * Returns true if `method` can pay `amount` centimes
 *
 * @param recurringInterval Months between two charges of a recurring payment. Null for a single payment. A recurring payment has to charge `MONTHLY_PRICE` per month of its interval
 */
export function depositAllowed(
  method: PaymentMethodName,
  recurringInterval: number | null,
  amount: number,
): boolean {
  const { provider, recurring } = PAYMENT_METHODS[method]
  if (
    !Number.isInteger(amount) ||
    amount < (provider === 'postfinance' ? POSTFINANCE_MINIMUM : 1)
  ) {
    return false
  }
  return (
    recurringInterval === null ||
    (recurring &&
      RECURRING_INTERVALS.includes(recurringInterval) &&
      amount === recurringInterval * MONTHLY_PRICE)
  )
}

/**
 * Returns true if an account may upload: it has lifetime, or `activeUntil` is later than `now`
 *
 * @param activeUntil When the account stops syncing: the end of its web time plus `GRACE_PERIOD`, or the end of its store subscriptions, whichever is later
 */
export function accountActive(
  activeUntil: Date | null,
  lifetime: boolean,
  now: Date,
): boolean {
  return lifetime || (activeUntil !== null && activeUntil > now)
}

/**
 * Returns true if an account may download: it may upload, or support lets it read until after `now`
 */
export function accountReadable(
  activeUntil: Date | null,
  lifetime: boolean,
  readableUntil: Date | null,
  now: Date,
): boolean {
  return (
    accountActive(activeUntil, lifetime, now) ||
    (readableUntil !== null && readableUntil > now)
  )
}

/**
 * How long we keep an account after its paid time ends, in ms. The cleanup then deletes it, with the wallets it owns
 */
export const ACCOUNT_RETENTION = Duration.fromObject({ years: 1 }).toMillis()

/**
 * How long we keep an account that never paid after it signed up, in ms. The cleanup then deletes it
 */
export const NEVER_PAID_RETENTION = Duration.fromObject({ days: 30 }).toMillis()

/**
 * `detail` of the `failed_precondition` refusal that ends every stream of an account that may not download. A refusal without it only refuses uploads
 */
export const ACCOUNT_SUSPENDED = 'suspended'

/**
 * Number of characters of a support proof code, once normalised
 */
export const PROOF_CODE_LENGTH = 20

/**
 * Get a support proof code in upper case, without the spaces and dashes a person may type in it
 */
export function normalizeProofCode(typed: string): string {
  return typed.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/**
 * Returns true if an account has lifetime, or `paidUntil` is later than `now`. Unlike `accountActive`, the grace period doesn't count
 *
 * Only such an account may change who a wallet is shared with, or start a key rotation
 */
export function paidUp(
  paidUntil: Date | null,
  lifetime: boolean,
  now: Date,
): boolean {
  return lifetime || (paidUntil !== null && paidUntil > now)
}

/**
 * Remove the whitespace a person typed into a transaction id
 */
export function normalizeTransactionId(typed: string): string {
  return typed.replace(/\s+/g, '')
}
