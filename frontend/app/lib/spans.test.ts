import { describe, expect, it } from 'vitest'
import { DateTime, Settings } from 'luxon'
import {
  bucketUnit,
  bucketsOf,
  CUSTOM_SPAN,
  customRange,
  CYCLE_SPANS,
  DEFAULT_SPAN,
  lastYearRange,
  nextRange,
  PERIOD_SPANS,
  previousRange,
  SPANS,
  spanIndexFromKey,
  spanKey,
  spanRange,
  type CycleUnit,
  type Range,
} from './spans'

// ranges are read in the device's time zone, so we fix it for the dates below to be stable
// Europe/Zurich has daylight saving time, so we can test clock changes
Settings.defaultZone = 'Europe/Zurich'

const PERIOD = (unit: string) =>
  PERIOD_SPANS.find((span) => span.type === 'period' && span.unit === unit)!

const CYCLE = (unit: CycleUnit) =>
  CYCLE_SPANS.find((span) => span.unit === unit)!

const at = (moment: string) => DateTime.fromISO(moment)

function range(from: string, to: string): Range {
  return {
    from: DateTime.fromISO(from).toJSDate(),
    to: DateTime.fromISO(to).toJSDate(),
  }
}

const iso = (date: Date) =>
  DateTime.fromJSDate(date).toISO({ suppressMilliseconds: true })

describe('spanKey', () => {
  it('keys a period by its unit and a cycle by its unit and where it starts', () => {
    expect(spanKey(SPANS[DEFAULT_SPAN]!)).toBe('year')
    expect(spanKey(CYCLE('halfyear'))).toBe('halfyear-from')
  })
})

describe('spanIndexFromKey', () => {
  it('finds every span from its own key', () => {
    for (const [index, span] of SPANS.entries()) {
      expect(spanIndexFromKey(spanKey(span))).toBe(index)
    }
  })

  it('finds no span for an unknown key', () => {
    expect(spanIndexFromKey('fortnight')).toBe(null)
    expect(spanIndexFromKey('')).toBe(null)
    expect(spanIndexFromKey('3')).toBe(null)
  })
})

describe('customRange', () => {
  it('covers both days in full, from the first moment of the start to the first moment after the end', () => {
    const range = customRange('2026-03-05', '2026-03-25')

    expect(iso(range.from)).toBe('2026-03-05T00:00:00+01:00')
    expect(iso(range.to)).toBe('2026-03-26T00:00:00+01:00')
  })

  it('covers a single day when the start and the end are the same', () => {
    const range = customRange('2026-03-05', '2026-03-05')

    expect(iso(range.to)).toBe('2026-03-06T00:00:00+01:00')
  })

  it('ends on midnight across a clock change rather than 24 hours later', () => {
    // clocks go forward on 29 March 2026 in Zurich
    const range = customRange('2026-03-28', '2026-03-29')

    expect(iso(range.to)).toBe('2026-03-30T00:00:00+02:00')
  })
})

describe('spanRange', () => {
  it('ends the current cycle at the next full hour, like the current period', () => {
    const current = spanRange(CYCLE('month'), 0, 25, at('2026-12-24T15:20'))

    expect(iso(current.from)).toBe('2026-11-25T00:00:00+01:00')
    expect(iso(current.to)).toBe('2026-12-24T16:00:00+01:00')
  })

  it('starts the current cycle on its start day, once that day has come', () => {
    const current = spanRange(CYCLE('month'), 0, 24, at('2026-12-24T15:20'))

    expect(iso(current.from)).toBe('2026-12-24T00:00:00+01:00')
  })

  it('starts a cycle on the last day of a month too short for its start day', () => {
    const now = at('2026-03-05T12:00')
    const cycle = CYCLE('month')

    expect(iso(spanRange(cycle, 0, 31, now).from)).toBe(
      '2026-02-28T00:00:00+01:00',
    )
    const previous = spanRange(cycle, 1, 31, now)
    expect(iso(previous.from)).toBe('2026-01-31T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-02-28T00:00:00+01:00')
    const older = spanRange(cycle, 2, 31, now)
    expect(iso(older.from)).toBe('2025-12-31T00:00:00+01:00')
    expect(iso(older.to)).toBe('2026-01-31T00:00:00+01:00')
  })

  it('moves on to the next cycle on the start day of a long month', () => {
    const now = at('2026-03-31T12:00')

    expect(iso(spanRange(CYCLE('month'), 0, 31, now).from)).toBe(
      '2026-03-31T00:00:00+02:00',
    )
    const previous = spanRange(CYCLE('month'), 1, 31, now)
    expect(iso(previous.from)).toBe('2026-02-28T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-31T00:00:00+02:00')
  })

  it('starts a week cycle on its weekday', () => {
    // 24 December 2026 is a Thursday, the 4th day of an ISO week
    expect(
      iso(spanRange(CYCLE('week'), 0, 4, at('2026-12-24T09:00')).from),
    ).toBe('2026-12-24T00:00:00+01:00')
    const wednesday = spanRange(CYCLE('week'), 1, 4, at('2026-12-23T09:00'))
    expect(iso(wednesday.from)).toBe('2026-12-10T00:00:00+01:00')
    expect(iso(wednesday.to)).toBe('2026-12-17T00:00:00+01:00')
  })

  it('keeps a week cycle on whole days across a clock change', () => {
    // clocks go forward on 29 March 2026 in Zurich
    const week = spanRange(CYCLE('week'), 1, 1, at('2026-04-01T09:00'))

    expect(iso(week.from)).toBe('2026-03-23T00:00:00+01:00')
    expect(iso(week.to)).toBe('2026-03-30T00:00:00+02:00')
  })

  it('aligns quarters, half-years and years on their start month across years', () => {
    const now = at('2026-01-10T09:00')

    const quarter = spanRange(CYCLE('quarter'), 1, 2, now)
    expect(iso(quarter.from)).toBe('2025-08-01T00:00:00+02:00')
    expect(iso(quarter.to)).toBe('2025-11-01T00:00:00+01:00')
    expect(iso(spanRange(CYCLE('halfyear'), 0, 9, now).from)).toBe(
      '2025-09-01T00:00:00+02:00',
    )
    const year = spanRange(CYCLE('year'), 1, 4, now)
    expect(iso(year.from)).toBe('2024-04-01T00:00:00+02:00')
    expect(iso(year.to)).toBe('2025-04-01T00:00:00+02:00')
  })
})

describe('previousRange', () => {
  it('gives a period span the same days of the previous period, however long that period is', () => {
    // shifting March back by 31 days would give Feb 1 to Mar 4, and overlap March
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-01', '2026-04-01'),
      0,
    )

    expect(iso(previous.from)).toBe('2026-02-01T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-01T00:00:00+01:00')
  })

  it('covers as much of the previous period as has elapsed in this one', () => {
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-01', '2026-03-10T14:00'),
      0,
    )

    expect(iso(previous.from)).toBe('2026-02-01T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-02-10T14:00:00+01:00')
  })

  it('lands on the last day of a shorter period rather than spilling into the next one', () => {
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-31', '2026-04-01'),
      0,
    )

    expect(iso(previous.from)).toBe('2026-02-28T00:00:00+01:00')
  })

  it('shifts a custom range back by its own length', () => {
    const previous = previousRange(
      CUSTOM_SPAN,
      range('2026-03-05', '2026-03-25'),
      0,
    )

    expect(iso(previous.from)).toBe('2026-02-13T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-05T00:00:00+01:00')
  })

  it('gives a cycle the cycle before, starting on its own start day rather than a month earlier', () => {
    // shifting 28 February back a month would give 28 January, but the cycle starts on the 31st
    const previous = previousRange(
      CYCLE('month'),
      range('2026-02-28', '2026-03-31'),
      31,
    )

    expect(iso(previous.from)).toBe('2026-01-31T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-02-28T00:00:00+01:00')
  })

  it('gives a whole cycle the whole cycle before, even when that one is longer', () => {
    const previous = previousRange(
      CYCLE('month'),
      range('2026-03-31', '2026-04-30'),
      31,
    )

    expect(iso(previous.from)).toBe('2026-02-28T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-31T00:00:00+02:00')
  })

  it('covers as much of the cycle before as has elapsed in this one', () => {
    const previous = previousRange(
      CYCLE('month'),
      range('2026-02-28', '2026-03-10T14:00'),
      31,
    )

    expect(iso(previous.from)).toBe('2026-01-31T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-02-10T14:00:00+01:00')
  })
})

describe('lastYearRange', () => {
  it('shifts both ends back one year', () => {
    const last = lastYearRange(range('2026-03-01', '2026-04-01'))

    expect(iso(last.from)).toBe('2025-03-01T00:00:00+01:00')
    expect(iso(last.to)).toBe('2025-04-01T00:00:00+02:00')
  })

  it('lands on February 28 for a leap day, rather than on March 1', () => {
    const last = lastYearRange(range('2024-02-29', '2024-03-01'))

    expect(iso(last.from)).toBe('2023-02-28T00:00:00+01:00')
  })
})

describe('nextRange', () => {
  it('gives a period span the whole next period, not only its elapsed part', () => {
    // April in full, even on 10 March
    const next = nextRange(
      PERIOD('month'),
      range('2026-03-01', '2026-03-10'),
      0,
    )

    expect(iso(next.from)).toBe('2026-04-01T00:00:00+02:00')
    expect(iso(next.to)).toBe('2026-05-01T00:00:00+02:00')
  })

  it('shifts a custom range forward by its own length', () => {
    const next = nextRange(CUSTOM_SPAN, range('2026-03-05', '2026-03-25'), 0)

    expect(iso(next.from)).toBe('2026-03-25T00:00:00+01:00')
    expect(iso(next.to)).toBe('2026-04-14T00:00:00+02:00')
  })

  it('gives a cycle the whole cycle after, ending on its own start day', () => {
    const next = nextRange(
      CYCLE('month'),
      range('2026-02-28', '2026-03-10'),
      31,
    )

    expect(iso(next.from)).toBe('2026-03-31T00:00:00+02:00')
    expect(iso(next.to)).toBe('2026-04-30T00:00:00+02:00')
  })
})

describe('bucketUnit', () => {
  it('splits a range into points a chart can draw without crowding its axis', () => {
    expect(bucketUnit(range('2026-03-10', '2026-03-11'))).toBe('hour')
    expect(bucketUnit(range('2026-03-01', '2026-03-08'))).toBe('day')
    expect(bucketUnit(range('2026-03-01', '2026-04-01'))).toBe('day')
    expect(bucketUnit(range('2026-01-01', '2026-04-01'))).toBe('week')
    expect(bucketUnit(range('2026-01-01', '2026-07-01'))).toBe('month')
    expect(bucketUnit(range('2026-01-01', '2027-01-01'))).toBe('month')
  })

  it('picks a unit for any range from its length', () => {
    expect(bucketUnit(range('2026-03-01', '2026-03-02T06:00'))).toBe('hour')
    expect(bucketUnit(range('2020-01-01', '2026-01-01'))).toBe('month')
  })
})

describe('bucketsOf', () => {
  it('starts every bucket on a boundary of its unit', () => {
    const buckets = bucketsOf(range('2026-03-10', '2026-06-20'), 'month')

    expect(buckets.map(iso)).toEqual([
      '2026-03-01T00:00:00+01:00',
      '2026-04-01T00:00:00+02:00',
      '2026-05-01T00:00:00+02:00',
      '2026-06-01T00:00:00+02:00',
    ])
  })

  it('counts calendar days across a spring clock change rather than fixed 24-hour steps', () => {
    // Europe/Zurich loses an hour on 29 March 2026, so the range is 743 hours and not 744
    const buckets = bucketsOf(range('2026-03-01', '2026-04-01'), 'day')

    expect(buckets).toHaveLength(31)
    expect(iso(buckets[30]!)).toBe('2026-03-31T00:00:00+02:00')
  })

  it('counts calendar days across an autumn clock change rather than fixed 24-hour steps', () => {
    const buckets = bucketsOf(range('2026-10-01', '2026-11-01'), 'day')

    expect(buckets).toHaveLength(31)
    expect(iso(buckets[30]!)).toBe('2026-10-31T00:00:00+01:00')
  })

  it('adds no bucket after a range ending exactly on a boundary', () => {
    const buckets = bucketsOf(range('2026-03-01', '2026-03-04'), 'day')

    expect(buckets.map(iso)).toEqual([
      '2026-03-01T00:00:00+01:00',
      '2026-03-02T00:00:00+01:00',
      '2026-03-03T00:00:00+01:00',
    ])
  })

  it('gives an empty range no buckets', () => {
    expect(bucketsOf(range('2026-03-01', '2026-03-01'), 'day')).toEqual([])
  })
})
