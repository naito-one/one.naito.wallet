import { DateTime, Duration, type DateTimeUnit } from 'luxon'

/**
 * Time span to filter a list: a duration ending now, a calendar period, days the user picks, or all time
 */
export type Span =
  | { type: 'duration'; duration: Duration }
  | { type: 'period'; unit: DateTimeUnit }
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
 * Duration spans offered to the user
 */
export const DURATION_SPANS: Span[] = [
  { days: 7 },
  { days: 30 },
  { weeks: 12 },
  { months: 6 },
  { years: 1 },
].map((span): Span => ({
  type: 'duration',
  duration: Duration.fromObject(span),
}))

/**
 * Calendar period spans offered to the user
 */
export const PERIOD_SPANS: Span[] = (
  ['day', 'week', 'month', 'quarter', 'year'] as DateTimeUnit[]
).map((unit): Span => ({ type: 'period', unit }))

/**
 * Get the unit and count of a duration span. Each span uses one unit, so a translation needs one plural form
 */
export function durationParts(span: Span & { type: 'duration' }): {
  unit: string
  count: number
} {
  const [unit, count] = Object.entries(span.duration.toObject())[0]!
  return { unit, count }
}

/**
 * Span covering the days the user picks. The days themselves are stored outside the span, such as in `RecordFilter`
 */
export const CUSTOM_SPAN: Span = { type: 'custom' }

/**
 * Span covering all time. Only offered by the export, because a page would load the whole wallet
 */
export const ALL_TIME_SPAN: Span = { type: 'all' }

/**
 * Every span offered to the user, durations first, then periods, custom and all time. The picker stores an index into this array
 */
export const SPANS: Span[] = [
  ...DURATION_SPANS,
  ...PERIOD_SPANS,
  CUSTOM_SPAN,
  ALL_TIME_SPAN,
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

/**
 * Get the range of a span other than custom
 *
 * Durations and the current period end at the next full hour. A record saved during the hour is then inside the range, and the range only changes once an hour
 *
 * @param page How many periods back from the current one. Ignored by durations and all time
 */
export function spanRange(
  span: Exclude<Span, { type: 'custom' }>,
  page: number,
  now: DateTime = DateTime.now(),
): Range {
  if (span.type === 'all') {
    return { from: ALL_TIME_FROM, to: ALL_TIME_TO }
  }
  const end = now.startOf('hour').plus({ hours: 1 })
  if (span.type === 'duration') {
    return { from: end.minus(span.duration).toJSDate(), to: end.toJSDate() }
  }
  const start = now.startOf(span.unit)
  return {
    from: start.minus({ [span.unit]: page }).toJSDate(),
    // a record dated later in the current period isn't counted yet
    to: (page === 0 ? end : start.minus({ [span.unit]: page - 1 })).toJSDate(),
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
  const { unit, count } = durationParts(span)
  return `${count}${unit}`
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
 * A period span shifts back by one unit, so March 1st compares with February 1st. Other ranges shift back by their own length
 */
export function previousRange(span: Span, range: Range): Range {
  const shift =
    span.type === 'custom' || span.type === 'all'
      ? rangeLength(range)
      : span.type === 'duration'
        ? span.duration
        : Duration.fromObject({ [span.unit]: 1 })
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
 * Get the range of a projection: the whole next period, or the same length after any other range
 */
export function nextRange(span: Span, range: Range): Range {
  if (span.type === 'period') {
    const start = DateTime.fromJSDate(range.from)
      .startOf(span.unit)
      .plus({ [span.unit]: 1 })
    return {
      from: start.toJSDate(),
      to: start.plus({ [span.unit]: 1 }).toJSDate(),
    }
  }
  const length = span.type === 'duration' ? span.duration : rangeLength(range)
  const start = DateTime.fromJSDate(range.to)
  return { from: start.toJSDate(), to: start.plus(length).toJSDate() }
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
