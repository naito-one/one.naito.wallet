import { Duration } from 'luxon'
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
