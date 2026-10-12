import { DateTime } from 'luxon'
import { RRuleTemporal, type TemporalZonedDateTimeInput } from 'rrule-temporal'
import { uuidv5 } from './uuid'

/**
 * Kind of row created for an occurrence, so the rows of one occurrence get different ids
 *
 * `records:in` is the incoming record of a transfer
 */
export type OccurrenceDomain = 'entry' | 'records' | 'records:in'

/**
 * Get the id of a row of an occurrence. Every device computes the same id
 *
 * So two offline devices acting on the same occurrence write the same row, and last-write-wins keeps one
 */
export function occurrenceId(
  plannedId: string,
  date: Date,
  domain: OccurrenceDomain,
): string {
  return uuidv5(plannedId, `${domain}:${date.toISOString()}`)
}

/**
 * Recurrences offered in the form, with their translation keys
 *
 * A planned payment accepts any RFC 5545 rule. Other rules, like imported ones, are shown as text
 */
export const RECURRENCES = [
  { key: 'daily', rule: 'FREQ=DAILY' },
  { key: 'weekly', rule: 'FREQ=WEEKLY' },
  { key: 'monthly', rule: 'FREQ=MONTHLY' },
  { key: 'yearly', rule: 'FREQ=YEARLY' },
] as const

/**
 * Get the translation key of a recurrence rule. Null if the form doesn't offer the rule
 */
export function recurrenceKey(rule: string): string | null {
  return RECURRENCES.find((one) => one.rule === rule)?.key ?? null
}

/**
 * Most occurrences we expand for one rule, because a rule may never end
 */
// a daily payment takes thirty years to reach it
export const MAX_OCCURRENCES = 10_000

/**
 * Get the time zone of this device. Planned payments created here keep it
 */
export function deviceZone(): string {
  return DateTime.local().zoneName
}

/**
 * Get the first `count` occurrences of a schedule, starting at `startDate`
 *
 * @param rule RFC 5545 RRULE without `DTSTART`. Null for a one-time payment
 * @param zone Time zone of the planned payment, so every device gets the same dates across daylight saving changes
 */
export function occurrencesFrom(
  startDate: Date,
  rule: string | null,
  count: number,
  zone: string,
): Date[] {
  if (count <= 0) {
    return []
  }
  if (!rule) {
    return [startDate]
  }
  const ceiling = Math.min(count, MAX_OCCURRENCES)
  const dates: Date[] = []
  walk(startDate, rule, zone, (date) => {
    dates.push(date)
    return dates.length < ceiling
  })
  return dates
}

/**
 * Get the occurrences of a schedule from `from` included to `to` excluded, up to `MAX_OCCURRENCES`
 *
 * @param zone Time zone of the planned payment, so every device gets the same dates
 */
export function occurrencesBetween(
  startDate: Date,
  rule: string | null,
  from: Date,
  to: Date,
  zone: string,
): Date[] {
  if (!rule) {
    return startDate >= from && startDate < to ? [startDate] : []
  }
  const dates: Date[] = []
  // not using `between`, because it expands the whole span without a limit. an imported rule could repeat every second
  walk(startDate, rule, zone, (date) => {
    if (date >= from && date < to) {
      dates.push(date)
    }
    return date < to && dates.length < MAX_OCCURRENCES
  })
  return dates
}

/**
 * Get the occurrences of a schedule from its start date up to the first one `isLast` accepts, up to `MAX_OCCURRENCES`
 *
 * @param zone Time zone of the planned payment, so every device gets the same dates
 */
export function occurrencesThrough(
  startDate: Date,
  rule: string | null,
  zone: string,
  isLast: (date: Date) => boolean,
): Date[] {
  if (!rule) {
    return [startDate]
  }
  const dates: Date[] = []
  walk(startDate, rule, zone, (date) => {
    dates.push(date)
    return !isLast(date) && dates.length < MAX_OCCURRENCES
  })
  return dates
}

/**
 * Get the first occurrence of a schedule after `after`. Null if there is none
 */
export function nextOccurrence(
  startDate: Date,
  rule: string | null,
  after: Date,
  zone: string,
): Date | null {
  if (!rule) {
    return startDate > after ? startDate : null
  }
  const next = expand(startDate, rule, zone).next(after, false)
  return next ? new Date(next.epochMilliseconds) : null
}

/**
 * Visit the occurrences of a schedule in order, until `visit` returns false
 */
function walk(
  startDate: Date,
  rule: string,
  zone: string,
  visit: (date: Date) => boolean,
): void {
  // the callback of `all` can stop an endless rule
  expand(startDate, rule, zone).all((occurrence) =>
    visit(new Date(occurrence.epochMilliseconds)),
  )
}

function expand(startDate: Date, rule: string, zone: string): RRuleTemporal {
  return new RRuleTemporal({
    rruleString: rule,
    dtstart: zoned(startDate, zone),
    tzid: zone,
  })
}

/**
 * Convert `date` to the zoned date the rrule library expects, without a Temporal polyfill
 */
function zoned(date: Date, zone: string): TemporalZonedDateTimeInput {
  // the string keeps its offset, or the library reads it as a wall clock time in `zone`
  return {
    timeZoneId: zone,
    toString: () => `${date.toISOString()}[${zone}]`,
  }
}
