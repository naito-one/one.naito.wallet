import { DateTime } from 'luxon'
import { RRule } from 'rrule'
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
  const expansion = expand(startDate, rule, zone)
  const dates: Date[] = []
  // `all` takes a callback so that an endless rule can be stopped rather than expanded for ever
  expansion.all((date) => {
    dates.push(fromFloating(date, zone))
    return dates.length < Math.min(count, MAX_OCCURRENCES)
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
  const floor = toFloating(from, zone)
  const ceiling = toFloating(to, zone)
  const dates: Date[] = []
  // `all` rather than `between`, which expands the whole span however many occurrences that is: a rule the user never typed, such as one from an import, can name a frequency of seconds
  // both bounds are inclusive here because a wall clock carries no milliseconds, so `to` rounds down to the occurrence it was meant to exclude. the exact span is applied to the instants below
  expand(startDate, rule, zone).all((date) => {
    if (date >= floor && date <= ceiling) {
      dates.push(fromFloating(date, zone))
    }
    return date <= ceiling && dates.length < MAX_OCCURRENCES
  })
  return dates.filter((date) => date >= from && date < to)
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
  const next = expand(startDate, rule, zone).after(
    toFloating(after, zone),
    false,
  )
  return next ? fromFloating(next, zone) : null
}

function expand(startDate: Date, rule: string, zone: string): RRule {
  return new RRule({
    ...RRule.parseString(rule),
    dtstart: toFloating(startDate, zone),
  })
}

/**
 * The moment `date` reads as in `zone`, as the Date rrule would have to be given to mean it
 *
 * rrule has no notion of a zone: it reads and writes every Date as a wall clock in UTC. So the schedule is expanded over wall clocks, which is what keeps a monthly payment at 09:00 when the offset changes under it, and each one is read back as an instant with `fromFloating`
 */
function toFloating(date: Date, zone: string): Date {
  const local = DateTime.fromJSDate(date, { zone })
  return DateTime.fromObject(
    {
      year: local.year,
      month: local.month,
      day: local.day,
      hour: local.hour,
      minute: local.minute,
      second: local.second,
    },
    { zone: 'utc' },
  ).toJSDate()
}

/**
 * The instant a wall clock rrule produced stands for in `zone`
 */
function fromFloating(date: Date, zone: string): Date {
  const floating = DateTime.fromJSDate(date, { zone: 'utc' })
  return DateTime.fromObject(
    {
      year: floating.year,
      month: floating.month,
      day: floating.day,
      hour: floating.hour,
      minute: floating.minute,
      second: floating.second,
    },
    { zone },
  ).toJSDate()
}
