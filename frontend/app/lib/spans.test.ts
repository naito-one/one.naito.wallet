import { describe, expect, it } from 'vitest'
import { DateTime, Settings } from 'luxon'
import {
  bucketUnit,
  bucketsOf,
  CUSTOM_SPAN,
  customRange,
  DEFAULT_SPAN,
  DURATION_SPANS,
  lastYearRange,
  nextRange,
  PERIOD_SPANS,
  previousRange,
  SPANS,
  spanIndexFromKey,
  spanKey,
  type Range,
} from './spans'

// ranges are read in the device's time zone, so we fix it for the dates below to be stable
// Europe/Zurich has daylight saving time, so we can test clock changes
Settings.defaultZone = 'Europe/Zurich'

const PERIOD = (unit: string) =>
  PERIOD_SPANS.find((span) => span.type === 'period' && span.unit === unit)!

const DURATION = (days: number) =>
  DURATION_SPANS.find(
    (span) => span.type === 'duration' && span.duration.as('days') === days,
  )!

function range(from: string, to: string): Range {
  return {
    from: DateTime.fromISO(from).toJSDate(),
    to: DateTime.fromISO(to).toJSDate(),
  }
}

const iso = (date: Date) =>
  DateTime.fromJSDate(date).toISO({ suppressMilliseconds: true })

describe('spanKey', () => {
  it('keys a duration by its length and a period by its unit', () => {
    expect(spanKey(DURATION_SPANS[1]!)).toBe('30days')
    expect(spanKey(SPANS[DEFAULT_SPAN]!)).toBe('year')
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

describe('previousRange', () => {
  it('gives a period span the same days of the previous period, however long that period is', () => {
    // shifting March back by 31 days would give Feb 1 to Mar 4, and overlap March
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-01', '2026-04-01'),
    )

    expect(iso(previous.from)).toBe('2026-02-01T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-01T00:00:00+01:00')
  })

  it('covers as much of the previous period as has elapsed in this one', () => {
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-01', '2026-03-10T14:00'),
    )

    expect(iso(previous.from)).toBe('2026-02-01T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-02-10T14:00:00+01:00')
  })

  it('lands on the last day of a shorter period rather than spilling into the next one', () => {
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-31', '2026-04-01'),
    )

    expect(iso(previous.from)).toBe('2026-02-28T00:00:00+01:00')
  })

  it('shifts a duration span back by its own duration', () => {
    const previous = previousRange(
      DURATION(7),
      range('2026-03-10', '2026-03-17'),
    )

    expect(iso(previous.from)).toBe('2026-03-03T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-10T00:00:00+01:00')
  })

  it('shifts a custom range back by its own length', () => {
    const previous = previousRange(
      CUSTOM_SPAN,
      range('2026-03-05', '2026-03-25'),
    )

    expect(iso(previous.from)).toBe('2026-02-13T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-05T00:00:00+01:00')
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
    const next = nextRange(PERIOD('month'), range('2026-03-01', '2026-03-10'))

    expect(iso(next.from)).toBe('2026-04-01T00:00:00+02:00')
    expect(iso(next.to)).toBe('2026-05-01T00:00:00+02:00')
  })

  it('starts a duration span where the current one ends', () => {
    const next = nextRange(DURATION(7), range('2026-03-10', '2026-03-17'))

    expect(iso(next.from)).toBe('2026-03-17T00:00:00+01:00')
    expect(iso(next.to)).toBe('2026-03-24T00:00:00+01:00')
  })

  it('shifts a custom range forward by its own length', () => {
    const next = nextRange(CUSTOM_SPAN, range('2026-03-05', '2026-03-25'))

    expect(iso(next.from)).toBe('2026-03-25T00:00:00+01:00')
    expect(iso(next.to)).toBe('2026-04-14T00:00:00+02:00')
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
