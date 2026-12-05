import { DateTime, Duration } from 'luxon'
import { randomInt } from 'node:crypto'
import { extendedPaidUntil } from './shared'

/**
 * Most days of paid time we add on top of the time an account gets
 */
export const MAX_EXTRA_DAYS = 6

/**
 * Get the new `paidUntil` after adding `time` to the account
 *
 * We add up to `MAX_EXTRA_DAYS` random days, so `paidUntil` doesn't reveal when the time was added, or how much
 */
export function creditedPaidUntil(
  paidUntil: Date | null,
  time: Duration,
): Date {
  return extendedPaidUntil(paidUntil, time, randomInt(MAX_EXTRA_DAYS + 1))
}

/**
 * Get the `paidUntil` to keep for a store subscription that ended at `expiresAt`, once we forget the subscription
 *
 * Rounded down to midnight, then up to `MAX_EXTRA_DAYS` random days earlier, so `paidUntil` doesn't point at the store's records. Never later, so an account doesn't sync again for a few days
 */
export function foldedPaidUntil(expiresAt: Date): Date {
  return DateTime.fromJSDate(expiresAt, { zone: 'utc' })
    .startOf('day')
    .minus({ days: randomInt(MAX_EXTRA_DAYS + 1) })
    .toJSDate()
}
