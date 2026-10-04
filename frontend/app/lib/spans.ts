import { DateTime, Duration, type DateTimeUnit } from 'luxon'

/**
 * A span of time a list is narrowed to: either a duration ending now, or one calendar period
 */
export type Span =
  | { type: 'duration'; duration: Duration }
  | { type: 'period'; unit: DateTimeUnit }

/**
 * The spans the user chooses from, durations first
 */
export const SPANS: Span[] = [
  ...[
    { days: 7 },
    { days: 30 },
    { weeks: 12 },
    { months: 6 },
    { years: 1 },
  ].map((span): Span => ({
    type: 'duration',
    duration: Duration.fromObject(span),
  })),
  ...(['day', 'week', 'month', 'quarter', 'year'] as DateTimeUnit[]).map(
    (unit): Span => ({ type: 'period', unit }),
  ),
]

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
