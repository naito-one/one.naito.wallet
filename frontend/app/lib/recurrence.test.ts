import { DateTime } from 'luxon'
import { describe, expect, it } from 'vitest'
import {
  MAX_OCCURRENCES,
  nextOccurrence,
  occurrenceId,
  occurrencesBetween,
  occurrencesFrom,
  occurrencesThrough,
} from './recurrence'

const PLANNED = '00000000-0000-4000-8000-000000000001'
const OTHER_PLANNED = '00000000-0000-4000-8000-000000000002'

const MONTHLY = 'FREQ=MONTHLY'
const THREE_MONTHS = 'FREQ=MONTHLY;COUNT=3'

const JANUARY = new Date('2026-01-15T10:00:00.000Z')

describe('expanding a schedule', () => {
  it('gives one occurrence on its start date when there is no recurrence rule', () => {
    expect(occurrencesFrom(JANUARY, null, 5, 'UTC')).toEqual([JANUARY])
  })

  it('gives one occurrence per month for a monthly rule', () => {
    expect(occurrencesFrom(JANUARY, THREE_MONTHS, 5, 'UTC')).toEqual([
      JANUARY,
      new Date('2026-02-15T10:00:00.000Z'),
      new Date('2026-03-15T10:00:00.000Z'),
    ])
  })

  it('gives no more occurrences than it was asked for', () => {
    expect(occurrencesFrom(JANUARY, MONTHLY, 2, 'UTC')).toEqual([
      JANUARY,
      new Date('2026-02-15T10:00:00.000Z'),
    ])
  })

  it('keeps a recurring payment at the same local time across a daylight saving change', () => {
    // 09:00 in Zurich. Zurich is UTC+1 in March and UTC+2 in April
    const start = new Date('2026-03-01T08:00:00.000Z')
    const [march, april] = occurrencesFrom(start, MONTHLY, 2, 'Europe/Zurich')

    expect(march).toEqual(start)
    expect(april).toEqual(new Date('2026-04-01T07:00:00.000Z'))
    for (const occurrence of [march!, april!]) {
      expect(
        DateTime.fromJSDate(occurrence, { zone: 'Europe/Zurich' }).hour,
      ).toBe(9)
    }
  })

  it('starts on the instant it was given, whatever zone it is read in', () => {
    // Kathmandu is UTC+05:45. Reading the start as a wall clock time would move it
    expect(occurrencesFrom(JANUARY, MONTHLY, 1, 'Asia/Kathmandu')).toEqual([
      JANUARY,
    ])
  })

  it('leaves out an occurrence falling on the exclusive end of the range', () => {
    const occurrences = occurrencesBetween(
      JANUARY,
      MONTHLY,
      JANUARY,
      new Date('2026-03-15T10:00:00.000Z'),
      'UTC',
    )

    expect(occurrences).toEqual([JANUARY, new Date('2026-02-15T10:00:00.000Z')])
  })

  it('leaves out an occurrence before the start of the range', () => {
    const occurrences = occurrencesBetween(
      JANUARY,
      MONTHLY,
      new Date('2026-02-01T00:00:00.000Z'),
      new Date('2026-03-01T00:00:00.000Z'),
      'UTC',
    )

    expect(occurrences).toEqual([new Date('2026-02-15T10:00:00.000Z')])
  })

  it('stops at the ceiling for a rule with endless occurrences in the range', () => {
    const to = new Date('2027-01-15T10:00:00.000Z')

    const dates = occurrencesBetween(
      JANUARY,
      'FREQ=SECONDLY',
      JANUARY,
      to,
      'UTC',
    )

    expect(dates).toHaveLength(MAX_OCCURRENCES)
  })
})

describe('the next occurrence', () => {
  it('is the first one after the moment asked about', () => {
    expect(
      nextOccurrence(
        JANUARY,
        MONTHLY,
        new Date('2026-02-20T00:00:00.000Z'),
        'UTC',
      ),
    ).toEqual(new Date('2026-03-15T10:00:00.000Z'))
  })

  it('is the start date itself for a payment that has not come due yet', () => {
    expect(
      nextOccurrence(
        JANUARY,
        null,
        new Date('2026-01-01T00:00:00.000Z'),
        'UTC',
      ),
    ).toEqual(JANUARY)
  })

  it('is nothing once a one-time payment has come due', () => {
    expect(
      nextOccurrence(
        JANUARY,
        null,
        new Date('2026-01-20T00:00:00.000Z'),
        'UTC',
      ),
    ).toBeNull()
  })

  it('is nothing once a rule has produced its last occurrence', () => {
    expect(
      nextOccurrence(
        JANUARY,
        THREE_MONTHS,
        new Date('2026-03-20T00:00:00.000Z'),
        'UTC',
      ),
    ).toBeNull()
  })
})

describe("an occurrence's identifier", () => {
  it("differs between the entry, the record and a transfer's arriving half", () => {
    const ids = new Set([
      occurrenceId(PLANNED, JANUARY, 'entry'),
      occurrenceId(PLANNED, JANUARY, 'records'),
      occurrenceId(PLANNED, JANUARY, 'records:in'),
    ])

    expect(ids.size).toBe(3)
  })

  it('differs between two occurrences of one planned payment', () => {
    expect(occurrenceId(PLANNED, JANUARY, 'records')).not.toBe(
      occurrenceId(PLANNED, new Date('2026-02-15T10:00:00.000Z'), 'records'),
    )
  })

  it('differs between two planned payments sharing an occurrence date', () => {
    expect(occurrenceId(PLANNED, JANUARY, 'records')).not.toBe(
      occurrenceId(OTHER_PLANNED, JANUARY, 'records'),
    )
  })
})

describe("a schedule's time zone", () => {
  it('decides the instants the rule produces', () => {
    // the US changes its clocks on 8 March and the EU on 29 March. On 15 March the two zones are one hour closer
    const from = new Date('2026-03-01T00:00:00.000Z')
    const to = new Date('2026-04-01T00:00:00.000Z')
    const zurich = occurrencesBetween(
      JANUARY,
      MONTHLY,
      from,
      to,
      'Europe/Zurich',
    )
    const newYork = occurrencesBetween(
      JANUARY,
      MONTHLY,
      from,
      to,
      'America/New_York',
    )

    expect(zurich).toEqual([new Date('2026-03-15T10:00:00.000Z')])
    expect(newYork).toEqual([new Date('2026-03-15T09:00:00.000Z')])
  })
})

describe('expanding a schedule until the caller stops it', () => {
  it('includes the occurrence the caller stops on', () => {
    const february = new Date('2026-02-15T10:00:00.000Z')

    expect(
      occurrencesThrough(JANUARY, MONTHLY, 'UTC', (date) => date >= february),
    ).toEqual([JANUARY, february])
  })

  it('gives one occurrence on its start date when there is no recurrence rule', () => {
    expect(occurrencesThrough(JANUARY, null, 'UTC', () => false)).toEqual([
      JANUARY,
    ])
  })

  it('ends where the rule ends when the caller never stops it', () => {
    expect(
      occurrencesThrough(JANUARY, THREE_MONTHS, 'UTC', () => false),
    ).toEqual([
      JANUARY,
      new Date('2026-02-15T10:00:00.000Z'),
      new Date('2026-03-15T10:00:00.000Z'),
    ])
  })

  it('stops at the ceiling for an endless rule the caller never stops', () => {
    expect(
      occurrencesThrough(JANUARY, 'FREQ=SECONDLY', 'UTC', () => false),
    ).toHaveLength(MAX_OCCURRENCES)
  })
})
