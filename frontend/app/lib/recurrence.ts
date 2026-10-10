import { DateTime } from 'luxon'
import { RRuleTemporal, type TemporalZonedDateTimeInput } from 'rrule-temporal'
import { uuidv5 } from './uuid'

/**
 * What an occurrence's identifier stands for, so that the rows one occurrence can produce never collide
 *
 * `records:in` is the half a transfer between two of the wallet's accounts arrives on, which needs an identifier of its own beside the half the money leaves
 */
export type OccurrenceDomain = 'entry' | 'records' | 'records:in'

/**
 * The identifier of one row of one occurrence, which every device computes the same way without talking to any other
 *
 * This is what lets two offline devices act on the same occurrence and settle by last-write-wins on one row, instead of leaving two duplicates behind
 */
export function occurrenceId(
  plannedId: string,
  date: Date,
  domain: OccurrenceDomain,
): string {
  return uuidv5(plannedId, `${domain}:${date.toISOString()}`)
}

/**
 * The schedules the form offers, each with the translation key naming it
 *
 * A planned payment can carry any RFC 5545 rule, and one that arrived from elsewhere is shown as its own text rather than refused
 */
export const RECURRENCES = [
  { key: 'daily', rule: 'FREQ=DAILY' },
  { key: 'weekly', rule: 'FREQ=WEEKLY' },
  { key: 'monthly', rule: 'FREQ=MONTHLY' },
  { key: 'yearly', rule: 'FREQ=YEARLY' },
] as const

/**
 * The translation key for a recurrence rule, or null for a rule the form does not offer
 */
export function recurrenceKey(rule: string): string | null {
  return RECURRENCES.find((one) => one.rule === rule)?.key ?? null
}

/**
 * How many occurrences a single expansion ever walks
 *
 * A rule with no end produces them for ever, so every walk needs a ceiling. It is high enough that no real schedule reaches it — a daily payment takes thirty years to — and low enough that hitting it costs nothing
 */
export const MAX_OCCURRENCES = 10_000

/**
 * The zone this device is in, which is the one a planned payment created here is read in from then on
 */
export function deviceZone(): string {
  return DateTime.local().zoneName
}

/**
 * The first `count` occurrences of a schedule, in order, starting at `startDate`
 *
 * @param rule An RFC 5545 RRULE without its `DTSTART`, which `startDate` supplies. Null for a payment that happens once
 * @param zone The zone the schedule is read in, which decides what "the same time every month" means across a daylight saving change. It is required, and comes from the planned payment rather than from the device, because two devices expanding one rule have to reach the same instants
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
 * Every occurrence of a schedule from `from` included to `to` excluded, up to `MAX_OCCURRENCES` of them
 *
 * @param zone The zone the schedule is read in, which comes from the planned payment rather than from the device, because two devices expanding one rule have to reach the same instants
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
  // we walk from the start date rather than calling `between`, which expands the whole span however many occurrences that is: a rule the user never typed, such as one from an import, can name a frequency of seconds
  walk(startDate, rule, zone, (date) => {
    if (date >= from && date < to) {
      dates.push(date)
    }
    return date < to && dates.length < MAX_OCCURRENCES
  })
  return dates
}

/**
 * Every occurrence of a schedule from its start date up to and including the first one `isLast` accepts, up to `MAX_OCCURRENCES` of them
 *
 * The caller decides where the walk ends from the dates themselves, which is how the planned payment list always offers one occurrence more than the user has settled
 *
 * @param zone The zone the schedule is read in, which comes from the planned payment rather than from the device, because two devices expanding one rule have to reach the same instants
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
 * The first occurrence of a schedule strictly after `after`, or null once it has none left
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
 * Visits the occurrences a schedule produces, in order, for as long as `visit` asks for another one
 *
 * @param visit Called with each occurrence as the instant it stands for, and returns whether the walk goes on
 */
function walk(
  startDate: Date,
  rule: string,
  zone: string,
  visit: (date: Date) => boolean,
): void {
  // `all` takes a callback so that an endless rule can be stopped rather than expanded for ever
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
 * `date` as the zoned start the library reads a rule from, which is an instant and the zone to expand it in
 *
 * The library takes any value carrying a zone and an ISO string, so this spares us a Temporal polyfill of our own. The offset has to stay on the string, or the instant reads as a wall clock in `zone` instead
 */
function zoned(date: Date, zone: string): TemporalZonedDateTimeInput {
  return {
    timeZoneId: zone,
    toString: () => `${date.toISOString()}[${zone}]`,
  }
}
