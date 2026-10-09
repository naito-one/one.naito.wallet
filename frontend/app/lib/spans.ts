import { DateTime, Duration, type DateTimeUnit } from 'luxon'

/**
 * A span of time a list is narrowed to: either a duration ending now, or one calendar period
 */
export type Span =
  | { type: 'duration'; duration: Duration }
  | { type: 'period'; unit: DateTimeUnit }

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
 * Every span the user chooses from, durations first. An index into this array is what the picker tracks
 */
export const SPANS: Span[] = [...DURATION_SPANS, ...PERIOD_SPANS]

/**
 * The span a list starts on, which is the current calendar year
 */
export const DEFAULT_SPAN = SPANS.findIndex(
  (span) => span.type === 'period' && span.unit === 'year',
)

/**
 * The moments a span covers, `from` included and `to` excluded
 *
 * @param page How many periods back from the current one, for a period span. A duration always ends now, so it ignores this
 */
export function spanRange(span: Span, page: number): { from: Date; to: Date } {
  const now = DateTime.now()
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
  if (span.type !== 'duration') {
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
