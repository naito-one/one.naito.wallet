import { DateTime, Duration, type DateTimeUnit } from 'luxon'

/**
 * A span of time a list is narrowed to: a duration ending now, one calendar period, or every moment a wallet can hold something on
 */
export type Span =
  | { type: 'duration'; duration: Duration }
  | { type: 'period'; unit: DateTimeUnit }
  | { type: 'all' }

/**
 * The moments a chart or a list covers, `from` included and `to` excluded
 *
 * A range does not have to be one a `Span` describes: the comparison ranges are shifted copies of one, and the user will later be able to pick a start and an end themselves
 */
export type Range = { from: Date; to: Date }

/**
 * How a range is cut into the points of a chart
 */
export type BucketUnit = 'hour' | 'day' | 'week' | 'month'

/**
 * The duration spans the user chooses from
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
 * The calendar period spans the user chooses from
 */
export const PERIOD_SPANS: Span[] = (
  ['day', 'week', 'month', 'quarter', 'year'] as DateTimeUnit[]
).map((unit): Span => ({ type: 'period', unit }))

/**
 * The unit and how many of it a duration span is made of. Every duration span uses a single unit, so that a language can give the whole phrase one plural form
 */
export function durationParts(span: Span & { type: 'duration' }): {
  unit: string
  count: number
} {
  const [unit, count] = Object.entries(span.duration.toObject())[0]!
  return { unit, count }
}

/**
 * The span covering every moment, which only the export offers: a page reading records out of the database would load the whole wallet to show them
 */
export const ALL_TIME_SPAN: Span = { type: 'all' }

/**
 * Every span the user chooses from, durations first and all time last. An index into this array is what the picker tracks
 */
export const SPANS: Span[] = [...DURATION_SPANS, ...PERIOD_SPANS, ALL_TIME_SPAN]

/**
 * Which span covers all time, as an index into `SPANS`
 */
export const ALL_TIME = SPANS.indexOf(ALL_TIME_SPAN)

/**
 * The span a list starts on, which is the current calendar year
 */
export const DEFAULT_SPAN = SPANS.findIndex(
  (span) => span.type === 'period' && span.unit === 'year',
)

// the ends of the all-time range, far enough out that no record a user can date and no occurrence a schedule can reach falls outside them
const ALL_TIME_FROM = new Date(Date.UTC(1900, 0, 1))
const ALL_TIME_TO = new Date(Date.UTC(2200, 0, 1))

/**
 * The moments a span covers, `from` included and `to` excluded
 *
 * @param page How many periods back from the current one, for a period span. A duration always ends now, and all time has no periods either, so both ignore this
 */
export function spanRange(span: Span, page: number): Range {
  const now = DateTime.now()
  if (span.type === 'all') {
    return { from: ALL_TIME_FROM, to: ALL_TIME_TO }
  }
  if (span.type === 'duration') {
    return { from: now.minus(span.duration).toJSDate(), to: now.toJSDate() }
  }
  const start = now.startOf(span.unit)
  return {
    from: start.minus({ [span.unit]: page }).toJSDate(),
    // the current period runs up to now rather than to its own end, so a record dated later today is not counted yet
    to: (page === 0 ? now : start.minus({ [span.unit]: page - 1 })).toJSDate(),
  }
}

/**
 * A span's name in a URL
 *
 * A duration is named by how long it is and a period by its unit, so no name is ever a position in `SPANS`: reordering that array would otherwise change which span an existing link asks for
 */
export function spanKey(span: Span): string {
  if (span.type === 'all') {
    return 'all'
  }
  if (span.type === 'period') {
    return span.unit
  }
  const { unit, count } = durationParts(span)
  return `${count}${unit}`
}

/**
 * Which span `key` names, as an index into `SPANS`, or null when no span carries it
 */
export function spanIndexFromKey(key: string): number | null {
  const index = SPANS.findIndex((span) => spanKey(span) === key)
  return index === -1 ? null : index
}

/**
 * How long `range` is, in calendar units rather than in milliseconds, so shifting a range by its own length crosses a clock change without gaining or losing an hour
 */
function rangeLength(range: Range): Duration {
  return DateTime.fromJSDate(range.to)
    .diff(DateTime.fromJSDate(range.from))
    .shiftTo('days', 'hours', 'minutes', 'seconds', 'milliseconds')
}

/**
 * How many days `range` covers, which a daily average divides by
 *
 * Counted in calendar days, so a day across a clock change counts as one rather than as 23 or 25 hours
 */
export function rangeDays(range: Range): number {
  return rangeLength(range).as('days')
}

/**
 * The range the current one is compared against: the period before it, or the same length of time before it where no span says what a period is
 *
 * A period span shifts both ends back by one of its own units instead of by however many days the period has, so comparing March against February compares the 1st to the 1st. The end moves with the start, so only as much of the period before as has elapsed of this one is counted.
 *
 * @param span The span `range` came from, or null for a range the user chose the ends of themselves
 */
export function previousRange(span: Span | null, range: Range): Range {
  const shift =
    span === null || span.type === 'all'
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
 * The same range one year earlier, whatever span it came from
 *
 * A 29 February lands on 28 February, since the year before has no 29th
 */
export function lastYearRange(range: Range): Range {
  return {
    from: DateTime.fromJSDate(range.from).minus({ years: 1 }).toJSDate(),
    to: DateTime.fromJSDate(range.to).minus({ years: 1 }).toJSDate(),
  }
}

/**
 * The range a projection covers: all of the period after the one `range` starts in, or the same length of time again for a range no span describes
 *
 * A period span gives the whole next period rather than the elapsed part of it, since nothing of it has happened yet.
 *
 * @param span The span `range` came from, or null for a range the user chose the ends of themselves
 */
export function nextRange(span: Span | null, range: Range): Range {
  if (span !== null && span.type === 'period') {
    const start = DateTime.fromJSDate(range.from)
      .startOf(span.unit)
      .plus({ [span.unit]: 1 })
    return {
      from: start.toJSDate(),
      to: start.plus({ [span.unit]: 1 }).toJSDate(),
    }
  }
  const length =
    span === null || span.type === 'all' ? rangeLength(range) : span.duration
  const start = DateTime.fromJSDate(range.to)
  return { from: start.toJSDate(), to: start.plus(length).toJSDate() }
}

/**
 * How long a range may be, in days, for each unit to still draw an axis the user can read. The first unit whose limit the range fits in wins, and a longer range than any of them is cut into months
 */
const BUCKET_LIMITS: { unit: BucketUnit; days: number }[] = [
  { unit: 'hour', days: 2 },
  { unit: 'day', days: 62 },
  { unit: 'week', days: 120 },
]

/**
 * Which unit to cut `range` into, so a chart of it has points the axis has room for
 *
 * The answer comes from how long the range is and not from the span it came from, so a range the user chose the ends of themselves is cut the same way as a span of the same length
 */
export function bucketUnit(range: Range): BucketUnit {
  const days = rangeLength(range).as('days')
  return BUCKET_LIMITS.find((limit) => days <= limit.days)?.unit ?? 'month'
}

/**
 * The start of every bucket of `range`, in order
 *
 * The first bucket starts on the boundary of its unit before `range.from`, so a range starting mid-month still groups by whole months, and a bucket starting on `range.to` is left out. The steps are calendar steps, so a day across a clock change is 23 or 25 hours long.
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
