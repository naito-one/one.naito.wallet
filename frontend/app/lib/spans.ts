import { DateTime, Duration, type DateTimeUnit } from 'luxon'

/**
 * Length of a cycle. A cycle is as long as a calendar period, but starts on a day the user picks
 */
export type CycleUnit = 'week' | 'month' | 'quarter' | 'halfyear' | 'year'

/**
 * Time span to filter a list: a calendar period, a cycle, days the user picks, or all time
 */
export type Span =
  | { type: 'period'; unit: DateTimeUnit }
  | { type: 'cycle'; unit: CycleUnit }
  | { type: 'custom' }
  | { type: 'all' }

/**
 * Time range, `from` included and `to` excluded. Doesn't have to match a `Span`
 */
export type Range = { from: Date; to: Date }

/**
 * Size of each point of a chart
 */
export type BucketUnit = 'hour' | 'day' | 'week' | 'month'

/**
 * Calendar period spans offered to the user
 */
export const PERIOD_SPANS: Span[] = (
  ['day', 'week', 'month', 'quarter', 'year'] as DateTimeUnit[]
).map((unit): Span => ({ type: 'period', unit }))

/**
 * Cycle spans offered to the user
 */
export const CYCLE_SPANS: (Span & { type: 'cycle' })[] = (
  ['week', 'month', 'quarter', 'halfyear', 'year'] as CycleUnit[]
).map((unit) => ({ type: 'cycle', unit }))

/**
 * Span covering the days the user picks. The days themselves are stored outside the span, such as in `RecordFilter`
 */
export const CUSTOM_SPAN: Span = { type: 'custom' }

/**
 * Span covering all time. Only offered by the export, because a page would load the whole wallet
 */
export const ALL_TIME_SPAN: Span = { type: 'all' }

/**
 * Every span offered to the user, in the order the picker shows them. The picker stores an index into this array
 */
export const SPANS: Span[] = [
  ALL_TIME_SPAN,
  ...PERIOD_SPANS,
  ...CYCLE_SPANS,
  CUSTOM_SPAN,
]

/**
 * Index of the custom span in `SPANS`
 */
export const CUSTOM = SPANS.indexOf(CUSTOM_SPAN)

/**
 * Index of the all-time span in `SPANS`
 */
export const ALL_TIME = SPANS.indexOf(ALL_TIME_SPAN)

/**
 * Index of the default span in `SPANS`, the current calendar year
 */
export const DEFAULT_SPAN = SPANS.findIndex(
  (span) => span.type === 'period' && span.unit === 'year',
)

// far enough that no record or occurrence falls outside
const ALL_TIME_FROM = new Date(Date.UTC(1900, 0, 1))
const ALL_TIME_TO = new Date(Date.UTC(2200, 0, 1))

/**
 * First day a custom range may start on, as an ISO date
 */
export const FIRST_DAY = '1900-01-01'

/**
 * Last day a custom range may end on, as an ISO date. Keeps a chart of the range to a few thousand points
 */
export const LAST_DAY = '2199-12-31'

// how many months each cycle lasts. a week cycle is counted in days
const CYCLE_MONTHS: Record<Exclude<CycleUnit, 'week'>, number> = {
  month: 1,
  quarter: 3,
  halfyear: 6,
  year: 12,
}

/**
 * Get the values the start of a cycle can take: a weekday from 1 for Monday to 7 for a week, a day of the month for a month, and a month from 1 to 12 for longer cycles
 */
export function cycleStarts(unit: CycleUnit): number[] {
  const count = unit === 'week' ? 7 : unit === 'month' ? 31 : 12
  return Array.from({ length: count }, (_, index) => index + 1)
}

/**
 * Get the start that makes the current cycle end today, the default when the user picks a cycle
 */
export function cycleStartEndingToday(
  unit: CycleUnit,
  now: DateTime = DateTime.now(),
): number {
  const tomorrow = now.plus({ days: 1 })
  if (unit === 'week') {
    return tomorrow.weekday
  }
  return unit === 'month' ? tomorrow.day : now.plus({ months: 1 }).month
}

/**
 * Move the first day of a cycle by `count` cycles. A start day past the end of a shorter month falls on its last day
 */
function shiftCycle(
  unit: CycleUnit,
  start: number,
  first: DateTime,
  count: number,
): DateTime {
  if (unit === 'week') {
    return first.plus({ weeks: count })
  }
  const shifted = first.plus({ months: count * CYCLE_MONTHS[unit] })
  return unit === 'month'
    ? shifted.set({ day: Math.min(start, shifted.daysInMonth!) })
    : shifted
}

/**
 * Get the first day of the cycle holding `moment`
 */
function cycleFirstDay(
  unit: CycleUnit,
  start: number,
  moment: DateTime,
): DateTime {
  const day = moment.startOf('day')
  if (unit === 'week') {
    // count back to the last day falling on the start weekday
    return day.minus({ days: (day.weekday - start + 7) % 7 })
  }
  if (unit === 'month') {
    const first = shiftCycle(unit, start, day.startOf('month'), 0)
    return first > moment ? shiftCycle(unit, start, first, -1) : first
  }
  const months = CYCLE_MONTHS[unit]
  return day
    .startOf('month')
    .minus({ months: (((day.month - start) % months) + months) % months })
}

/**
 * Get the range of a span other than custom
 *
 * The current period and the current cycle end at the next full hour. A record saved during the hour is then inside the range, and the range only changes once an hour
 *
 * @param page How many periods or cycles back from the current one. Ignored by all time
 * @param start Where a cycle starts, from `cycleStarts`. Ignored by other spans
 */
export function spanRange(
  span: Exclude<Span, { type: 'custom' }>,
  page: number,
  start: number,
  now: DateTime = DateTime.now(),
): Range {
  if (span.type === 'all') {
    return { from: ALL_TIME_FROM, to: ALL_TIME_TO }
  }
  const end = now.startOf('hour').plus({ hours: 1 })
  if (span.type === 'cycle') {
    const first = cycleFirstDay(span.unit, start, now)
    return {
      from: shiftCycle(span.unit, start, first, -page).toJSDate(),
      to: (page === 0
        ? end
        : shiftCycle(span.unit, start, first, 1 - page)
      ).toJSDate(),
    }
  }
  const first = now.startOf(span.unit)
  return {
    from: first.minus({ [span.unit]: page }).toJSDate(),
    // a record dated later in the current period isn't counted yet
    to: (page === 0 ? end : first.minus({ [span.unit]: page - 1 })).toJSDate(),
  }
}

/**
 * Get the key of a span in a URL
 *
 * Never an index into `SPANS`, so reordering it doesn't break links
 */
export function spanKey(span: Span): string {
  if (span.type === 'all' || span.type === 'custom') {
    return span.type
  }
  if (span.type === 'period') {
    return span.unit
  }
  return `${span.unit}-from`
}

/**
 * Get the index in `SPANS` of the span with `key`. Null if there is none
 */
export function spanIndexFromKey(key: string): number | null {
  const index = SPANS.findIndex((span) => spanKey(span) === key)
  return index === -1 ? null : index
}

/**
 * Get the range of a custom span, covering both days in full in the device's time zone
 *
 * @param from First day, as an ISO date
 * @param to Last day, as an ISO date
 */
export function customRange(from: string, to: string): Range {
  return {
    from: DateTime.fromISO(from).startOf('day').toJSDate(),
    to: DateTime.fromISO(to).plus({ days: 1 }).startOf('day').toJSDate(),
  }
}

/**
 * Get the days `range` covers, as ISO dates, the last one included
 */
export function rangeDates(range: Range): { from: string; to: string } {
  return {
    from: DateTime.fromJSDate(range.from).toISODate()!,
    // the end is exclusive, so the last day is the one before it
    to: DateTime.fromJSDate(range.to).minus({ milliseconds: 1 }).toISODate()!,
  }
}

/**
 * Get the length of `range` in calendar units, so shifting it across a clock change keeps whole days
 */
function rangeLength(range: Range): Duration {
  return DateTime.fromJSDate(range.to)
    .diff(DateTime.fromJSDate(range.from))
    .shiftTo('days', 'hours', 'minutes', 'seconds', 'milliseconds')
}

/**
 * Count the calendar days of `range`. A day across a clock change counts as one
 */
export function rangeDays(range: Range): number {
  return rangeLength(range).as('days')
}

/**
 * Get the range to compare `range` against
 *
 * A period span shifts back by one unit, so March 1st compares with February 1st. A cycle compares with the cycle before it. While a cycle is current, it compares with as long a stretch from the start of the cycle before. Other ranges shift back by their own length
 *
 * @param start Where a cycle starts. Ignored by other spans
 */
export function previousRange(span: Span, range: Range, start: number): Range {
  if (span.type === 'cycle') {
    const first = cycleFirstDay(
      span.unit,
      start,
      DateTime.fromJSDate(range.from),
    )
    const before = shiftCycle(span.unit, start, first, -1)
    // cycles differ in length, so a whole cycle compares with the whole cycle before
    const whole = range.to >= shiftCycle(span.unit, start, first, 1).toJSDate()
    const elapsed = before.plus(rangeLength(range))
    return {
      from: before.toJSDate(),
      to: (whole || elapsed > first ? first : elapsed).toJSDate(),
    }
  }
  const shift =
    span.type === 'period'
      ? Duration.fromObject({ [span.unit]: 1 })
      : rangeLength(range)
  return {
    from: DateTime.fromJSDate(range.from).minus(shift).toJSDate(),
    to: DateTime.fromJSDate(range.to).minus(shift).toJSDate(),
  }
}

/**
 * Get the same range one year earlier. February 29th becomes February 28th
 */
export function lastYearRange(range: Range): Range {
  return {
    from: DateTime.fromJSDate(range.from).minus({ years: 1 }).toJSDate(),
    to: DateTime.fromJSDate(range.to).minus({ years: 1 }).toJSDate(),
  }
}

/**
 * Get the range of a projection: the whole next period or cycle, or the same length after any other range
 *
 * @param start Where a cycle starts. Ignored by other spans
 */
export function nextRange(span: Span, range: Range, start: number): Range {
  if (span.type === 'cycle') {
    const first = cycleFirstDay(
      span.unit,
      start,
      DateTime.fromJSDate(range.from),
    )
    return {
      from: shiftCycle(span.unit, start, first, 1).toJSDate(),
      to: shiftCycle(span.unit, start, first, 2).toJSDate(),
    }
  }
  if (span.type === 'period') {
    const first = DateTime.fromJSDate(range.from)
      .startOf(span.unit)
      .plus({ [span.unit]: 1 })
    return {
      from: first.toJSDate(),
      to: first.plus({ [span.unit]: 1 }).toJSDate(),
    }
  }
  const first = DateTime.fromJSDate(range.to)
  return {
    from: first.toJSDate(),
    to: first.plus(rangeLength(range)).toJSDate(),
  }
}

// longest range for each unit that keeps the axis readable, in days. longer ranges use months
const BUCKET_LIMITS: { unit: BucketUnit; days: number }[] = [
  { unit: 'hour', days: 2 },
  { unit: 'day', days: 62 },
  { unit: 'week', days: 120 },
]

/**
 * Pick the bucket unit of `range` from its length, so the axis has room for every point
 */
export function bucketUnit(range: Range): BucketUnit {
  const days = rangeLength(range).as('days')
  return BUCKET_LIMITS.find((limit) => days <= limit.days)?.unit ?? 'month'
}

/**
 * Get the start of every bucket of `range`
 *
 * The first bucket starts on a unit boundary, so a range starting mid-month still groups by whole months
 */
export function bucketsOf(range: Range, unit: BucketUnit): Date[] {
  const end = DateTime.fromJSDate(range.to)
  const buckets: Date[] = []
  let cursor = DateTime.fromJSDate(range.from).startOf(unit)
  while (cursor < end) {
    buckets.push(cursor.toJSDate())
    cursor = cursor.plus({ [unit]: 1 })
  }
  return buckets
}
