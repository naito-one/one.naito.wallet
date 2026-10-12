import { describe, expect, it } from 'vitest'
import { DateTime, Settings } from 'luxon'
import {
  bucketUnit,
  bucketsOf,
  DEFAULT_SPAN,
  DURATION_SPANS,
  lastYearRange,
  nextRange,
  PERIOD_SPANS,
  previousRange,
  SPANS,
  spanIndexFromKey,
  spanKey,
  spanRange,
  type Range,
} from './spans'

// a range is read in the device's zone, so the dates below only name one instant each if the zone the test runs in is fixed. Europe/Zurich moves its clocks, which is what makes the two transitions below worth asserting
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
  it('names a duration by how long it is and a period by its unit', () => {
    expect(spanKey(DURATION_SPANS[1]!)).toBe('30days')
    expect(spanKey(SPANS[DEFAULT_SPAN]!)).toBe('year')
  })

  it('gives no two spans the same name', () => {
    const keys = SPANS.map(spanKey)

    expect(new Set(keys).size).toBe(SPANS.length)
  })

  it('tells a duration apart from a period, so one name can never read as the other', () => {
    // a key goes in a URL, and a link has to mean the same span whatever order SPANS is written in
    for (const span of DURATION_SPANS) {
      expect(spanKey(span)).toMatch(/\d/)
    }
    for (const span of PERIOD_SPANS) {
      expect(spanKey(span)).not.toMatch(/\d/)
    }
  })
})

describe('spanIndexFromKey', () => {
  it('finds every span back by its own name', () => {
    for (const [index, span] of SPANS.entries()) {
      expect(spanIndexFromKey(spanKey(span))).toBe(index)
    }
  })

  it('finds no span for a name none of them carries', () => {
    expect(spanIndexFromKey('fortnight')).toBe(null)
    expect(spanIndexFromKey('')).toBe(null)
    expect(spanIndexFromKey('3')).toBe(null)
  })
})

describe('previousRange', () => {
  it('gives a period span the same days of the period before, however many days that period has', () => {
    // a month shifted by its own length would run Feb 1 to Mar 4 and overlap the month being compared
    const previous = previousRange(
      PERIOD('month'),
      range('2026-03-01', '2026-04-01'),
    )

    expect(iso(previous.from)).toBe('2026-02-01T00:00:00+01:00')
    expect(iso(previous.to)).toBe('2026-03-01T00:00:00+01:00')
  })

  it('compares as much of the period before as has elapsed of this one', () => {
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

  it('shifts a range no span describes back by its own length, so an arbitrary start and end compares against what came before it', () => {
    const previous = previousRange(null, range('2026-03-05', '2026-03-25'))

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
  it('gives a period span the whole period after this one, not the elapsed part of it', () => {
    // the projection covers all of April, even read on the 10th of March
    const next = nextRange(PERIOD('month'), range('2026-03-01', '2026-03-10'))

    expect(iso(next.from)).toBe('2026-04-01T00:00:00+02:00')
    expect(iso(next.to)).toBe('2026-05-01T00:00:00+02:00')
  })

  it('starts a duration span where the current one ends', () => {
    const next = nextRange(DURATION(7), range('2026-03-10', '2026-03-17'))

    expect(iso(next.from)).toBe('2026-03-17T00:00:00+01:00')
    expect(iso(next.to)).toBe('2026-03-24T00:00:00+01:00')
  })

  it('carries the length of a range no span describes forward from its end', () => {
    const next = nextRange(null, range('2026-03-05', '2026-03-25'))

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

  it('answers for a range no span describes, since the unit comes from how long the range is', () => {
    expect(bucketUnit(range('2026-03-01', '2026-03-02T06:00'))).toBe('hour')
    expect(bucketUnit(range('2020-01-01', '2026-01-01'))).toBe('month')
  })

  it('picks the same unit for every span the picker offers as the span would suggest', () => {
    // the page before this one, so a period span is a whole period rather than however much of today has elapsed
    const units = SPANS.map((span) => bucketUnit(spanRange(span, 1)))

    // 7d, 30d, 12w, 6m, 1y, then day, week, month, quarter, year, then all time
    expect(units).toEqual([
      'day',
      'day',
      'week',
      'month',
      'month',
      'hour',
      'day',
      'day',
      'week',
      'month',
      'month',
    ])
  })
})

describe('bucketsOf', () => {
  it('starts every bucket on a boundary of its own unit, so a range starting mid-month still groups by whole months', () => {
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

  it('gives a range ending exactly on a boundary no bucket for what comes after it', () => {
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
