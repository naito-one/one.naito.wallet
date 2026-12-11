import { DateTime } from 'luxon'
import { RRuleTemporal, type TemporalZonedDateTimeInput } from 'rrule-temporal'
import { derivedId } from './uuid'

/**
 * Kind of row created for an occurrence, so the rows of one occurrence get different ids
 *
 * `records:in` is the incoming record of a transfer, `share:<debt id>` the debt share of the record
 */
export type OccurrenceDomain =
  'entry' | 'records' | 'records:in' | `share:${string}`

/**
 * Get the id of a row of an occurrence. Every device computes the same id
 *
 * So two offline devices acting on the same occurrence write the same row, and last-write-wins keeps one
 *
 * @param idKey `idKey` of the planned payment
 */
export function occurrenceId(
  idKey: Uint8Array,
  date: Date,
  domain: OccurrenceDomain,
): string {
  return derivedId(idKey, `${domain}:${date.toISOString()}`)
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

/**
 * RFC 5545 weekday codes, in the order of luxon's `weekday` from 1 to 7
 */
export const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const

export type WeekdayCode = (typeof WEEKDAYS)[number]

/**
 * Recurrence edited in the record form. `recurrenceRule` turns it into a rule for a given start date
 */
export interface Recurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  /**
   * Number of days, weeks, months or years between two payments
   */
  interval: number
  /**
   * Days of a weekly recurrence
   */
  weekdays: WeekdayCode[]
  /**
   * Whether a monthly recurrence pays on the day of the month of the start date, or on its weekday in the same week of the month
   */
  monthlyBy: 'day' | 'weekday'
  ending: 'never' | 'until' | 'count'
  /**
   * Last day that can have a payment, as an ISO date in the zone of the payment, or null when the recurrence doesn't end on a date
   */
  until: string | null
  /**
   * Number of payments, the first included, or null when the recurrence doesn't end after a number of payments
   */
  count: number | null
}

/**
 * Get a recurrence for a payment starting on `start`, before the user changes it
 */
export function startingRecurrence(start: Date, zone: string): Recurrence {
  return {
    frequency: 'monthly',
    interval: 1,
    weekdays: [weekdayOf(start, zone)],
    monthlyBy: 'day',
    ending: 'never',
    until: null,
    count: null,
  }
}

export function weekdayOf(start: Date, zone: string): WeekdayCode {
  return WEEKDAYS[DateTime.fromJSDate(start, { zone }).weekday - 1]!
}

/**
 * Get the week of the month `start` falls in, for a monthly recurrence by weekday. -1 means the last week
 */
// the fifth week isn't in every month, so it becomes the last one
export function weekOfMonth(start: Date, zone: string): 1 | 2 | 3 | 4 | -1 {
  const week = Math.ceil(DateTime.fromJSDate(start, { zone }).day / 7)
  return week === 5 ? -1 : (week as 1 | 2 | 3 | 4)
}

/**
 * Get the RFC 5545 rule of a recurrence starting on `start`
 *
 * @param zone Time zone the rule is expanded in. We read the start date's day and the until date in it
 */
export function recurrenceRule(
  recurrence: Recurrence,
  start: Date,
  zone: string,
): string {
  const parts = [`FREQ=${recurrence.frequency.toUpperCase()}`]
  if (recurrence.interval !== 1) {
    parts.push(`INTERVAL=${recurrence.interval}`)
  }
  if (recurrence.frequency === 'weekly' && recurrence.weekdays.length > 0) {
    const days = WEEKDAYS.filter((day) => recurrence.weekdays.includes(day))
    parts.push(`BYDAY=${days.join(',')}`)
  }
  if (recurrence.frequency === 'monthly') {
    if (recurrence.monthlyBy === 'weekday') {
      parts.push(`BYDAY=${weekOfMonth(start, zone)}${weekdayOf(start, zone)}`)
    } else {
      const day = DateTime.fromJSDate(start, { zone }).day
      // the month's last day among these. A payment on the 31st falls on the 30th in April
      if (day > 28) {
        const days = Array.from({ length: day - 27 }, (_, i) => 28 + i)
        parts.push(`BYMONTHDAY=${days.join(',')}`, 'BYSETPOS=-1')
      }
    }
  }
  if (recurrence.frequency === 'yearly') {
    const local = DateTime.fromJSDate(start, { zone })
    // a payment on February 29th falls on the 28th in other years
    if (local.month === 2 && local.day === 29) {
      parts.push('BYMONTH=2', 'BYMONTHDAY=28,29', 'BYSETPOS=-1')
    }
  }
  if (recurrence.ending === 'until') {
    const day = DateTime.fromISO(recurrence.until!, { zone }).toJSDate()
    parts.push(`UNTIL=${untilOf(day, zone)}`)
  }
  if (recurrence.ending === 'count') {
    parts.push(`COUNT=${recurrence.count}`)
  }
  return parts.join(';')
}

const UNTIL_FORMAT = "yyyyMMdd'T'HHmmss'Z'"

/**
 * Get the `UNTIL` value of a rule whose last occurrence is on the day of `date`, in `zone`
 */
export function untilOf(date: Date, zone: string): string {
  return DateTime.fromJSDate(date, { zone })
    .endOf('day')
    .toUTC()
    .toFormat(UNTIL_FORMAT)
}

/**
 * Split a rule into its fields. Null if a part has no value or a field appears twice
 */
function ruleFields(rule: string): Map<string, string> | null {
  const fields = new Map<string, string>()
  for (const part of rule.split(';')) {
    const [key, value] = part.split('=')
    if (!key || value === undefined || fields.has(key)) {
      return null
    }
    fields.set(key, value)
  }
  return fields
}

/**
 * Order of the fields in a normalised rule. Matches the order `recurrenceRule` writes. Other fields follow in alphabetical order
 */
const FIELD_ORDER = [
  'FREQ',
  'INTERVAL',
  'BYDAY',
  'BYMONTH',
  'BYMONTHDAY',
  'BYSETPOS',
  'UNTIL',
  'COUNT',
]

/**
 * Get a rule with the same occurrences from `start`, without the fields that change nothing, and with its fields in a fixed order. So the form can read rules from other apps, and every device shows the same rule
 *
 * A malformed rule is returned unchanged. So is a rule with lowercase fields or an `RRULE:` prefix
 *
 * @param zone Time zone the rule is expanded in. We read the start date's day in it
 */
export function normaliseRule(rule: string, start: Date, zone: string): string {
  const fields = ruleFields(rule)
  // the library reads lowercase fields and an `RRULE:` prefix too. Reordering those would give a rule it refuses
  if (
    !fields?.has('FREQ') ||
    [...fields.keys()].some((key) => !/^[A-Z]+$/.test(key))
  ) {
    return rule
  }
  const local = DateTime.fromJSDate(start, { zone })
  const frequency = fields.get('FREQ')

  if (fields.get('INTERVAL') === '1') {
    fields.delete('INTERVAL')
  }
  // the week start only matters for BYWEEKNO, and for weekly rules that skip weeks
  const weekStartMatters =
    fields.has('BYWEEKNO') ||
    (frequency === 'WEEKLY' && Number(fields.get('INTERVAL') ?? 1) > 1)
  if (fields.get('WKST') === 'MO' || !weekStartMatters) {
    fields.delete('WKST')
  }

  if (frequency === 'WEEKLY') {
    const days = fields.get('BYDAY')?.split(',')
    // a weekly rule without BY fields pays on the start date's weekday. Adding BYDAY next to another BY field would change which days pay
    if (![...fields.keys()].some((key) => key.startsWith('BY'))) {
      fields.set('BYDAY', weekdayOf(start, zone))
    } else if (
      days &&
      days.every((day) => WEEKDAYS.includes(day as WeekdayCode)) &&
      new Set(days).size === days.length
    ) {
      const sorted = WEEKDAYS.filter((day) => days.includes(day))
      fields.set('BYDAY', sorted.join(','))
    }
  }

  // without these fields, the rule pays on the start date's day
  const plainDays = !['BYDAY', 'BYSETPOS', 'BYYEARDAY', 'BYWEEKNO'].some(
    (key) => fields.has(key),
  )
  const onStartDay = fields.get('BYMONTHDAY') === String(local.day)
  if (plainDays && frequency === 'MONTHLY' && onStartDay) {
    fields.delete('BYMONTHDAY')
  }
  if (plainDays && frequency === 'YEARLY') {
    // a yearly rule with only BYMONTHDAY pays every month
    if (fields.has('BYMONTH') && onStartDay) {
      fields.delete('BYMONTHDAY')
    }
    if (
      !fields.has('BYMONTHDAY') &&
      fields.get('BYMONTH') === String(local.month)
    ) {
      fields.delete('BYMONTH')
    }
  }

  const rank = (key: string) => {
    const index = FIELD_ORDER.indexOf(key)
    return index === -1 ? FIELD_ORDER.length : index
  }
  return (
    [...fields.keys()]
      // not `localeCompare`, whose order depends on the device
      .sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
      .map((key) => `${key}=${fields.get(key)}`)
      .join(';')
  )
}

/**
 * Read a rule back into the recurrence the form edits. Null if `recurrenceRule` wouldn't write the normalised rule for this start date
 */
export function parseRecurrence(
  rule: string,
  start: Date,
  zone: string,
): Recurrence | null {
  const normalised = normaliseRule(rule, start, zone)
  const fields = ruleFields(normalised)
  if (!fields) {
    return null
  }

  const recurrence = startingRecurrence(start, zone)
  const frequency = fields.get('FREQ')?.toLowerCase()
  if (
    frequency !== 'daily' &&
    frequency !== 'weekly' &&
    frequency !== 'monthly' &&
    frequency !== 'yearly'
  ) {
    return null
  }
  recurrence.frequency = frequency
  recurrence.interval = Number(fields.get('INTERVAL') ?? 1)

  const byDay = fields.get('BYDAY')
  if (frequency === 'weekly' && byDay) {
    recurrence.weekdays = byDay.split(',') as WeekdayCode[]
  }
  if (frequency === 'monthly' && byDay) {
    recurrence.monthlyBy = 'weekday'
  }

  const until = fields.get('UNTIL')
  const count = fields.get('COUNT')
  if (until) {
    const date = DateTime.fromFormat(until, UNTIL_FORMAT, { zone: 'UTC' })
    if (!date.isValid) {
      return null
    }
    recurrence.ending = 'until'
    recurrence.until = date.setZone(zone).toISODate()!
  } else if (count) {
    recurrence.ending = 'count'
    recurrence.count = Number(count)
  }

  if (
    !isCount(recurrence.interval) ||
    (recurrence.ending === 'count' && !isCount(recurrence.count))
  ) {
    return null
  }
  // a rule with anything else, or written another way, is not one the form wrote
  return recurrenceRule(recurrence, start, zone) === normalised
    ? recurrence
    : null
}

function isCount(value: number | null): boolean {
  return value !== null && Number.isInteger(value) && value >= 1
}
