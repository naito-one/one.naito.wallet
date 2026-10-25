import { DateTime } from 'luxon'
import { describe, expect, it } from 'vitest'
import {
  MAX_OCCURRENCES,
  nextOccurrence,
  normaliseRule,
  occurrenceId,
  occurrencesBetween,
  occurrencesFrom,
  occurrencesThrough,
  parseRecurrence,
  recurrenceRule,
  startingRecurrence,
  type Recurrence,
} from './recurrence'

// `idKey` of two planned payments
const PLANNED = new Uint8Array(32).fill(1)
const OTHER_PLANNED = new Uint8Array(32).fill(2)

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

/**
 * A monthly recurrence that never ends, to override in each test
 */
function recurrence(fields: Partial<Recurrence>): Recurrence {
  return {
    frequency: 'monthly',
    interval: 1,
    weekdays: [],
    monthlyBy: 'day',
    ending: 'never',
    until: null,
    count: null,
    ...fields,
  }
}

/**
 * Format occurrences as wall clock dates in `zone`, to compare them with a calendar
 */
function days(dates: Date[], zone: string): string[] {
  return dates.map((date) => DateTime.fromJSDate(date, { zone }).toISODate()!)
}

describe('building a recurrence rule', () => {
  it('leaves out an interval of one', () => {
    expect(
      recurrenceRule(recurrence({ frequency: 'daily' }), JANUARY, 'UTC'),
    ).toBe('FREQ=DAILY')
  })

  it('repeats every few periods with an interval', () => {
    const rule = recurrenceRule(
      recurrence({ frequency: 'yearly', interval: 2 }),
      JANUARY,
      'UTC',
    )

    expect(days(occurrencesFrom(JANUARY, rule, 3, 'UTC'), 'UTC')).toEqual([
      '2026-01-15',
      '2028-01-15',
      '2030-01-15',
    ])
  })

  it('pays on the chosen weekdays of a weekly recurrence', () => {
    // a Thursday
    const rule = recurrenceRule(
      recurrence({ frequency: 'weekly', weekdays: ['WE', 'MO'] }),
      JANUARY,
      'UTC',
    )

    expect(days(occurrencesFrom(JANUARY, rule, 3, 'UTC'), 'UTC')).toEqual([
      '2026-01-19',
      '2026-01-21',
      '2026-01-26',
    ])
  })

  it('pays on the same day of every month for a start before the 29th', () => {
    expect(recurrenceRule(recurrence({}), JANUARY, 'UTC')).toBe('FREQ=MONTHLY')
  })

  it('pays on the last day of a month too short for the start day', () => {
    const start = new Date('2026-01-31T10:00:00.000Z')
    const rule = recurrenceRule(recurrence({}), start, 'UTC')

    expect(days(occurrencesFrom(start, rule, 4, 'UTC'), 'UTC')).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ])
  })

  it('keeps the start day in the months that have it', () => {
    const start = new Date('2027-11-30T10:00:00.000Z')
    const rule = recurrenceRule(recurrence({ interval: 3 }), start, 'UTC')

    // 2028 is a leap year
    expect(days(occurrencesFrom(start, rule, 3, 'UTC'), 'UTC')).toEqual([
      '2027-11-30',
      '2028-02-29',
      '2028-05-30',
    ])
  })

  it('pays on February 28th in the years without a 29th', () => {
    const start = new Date('2028-02-29T10:00:00.000Z')
    const rule = recurrenceRule(
      recurrence({ frequency: 'yearly' }),
      start,
      'UTC',
    )

    expect(days(occurrencesFrom(start, rule, 2, 'UTC'), 'UTC')).toEqual([
      '2028-02-29',
      '2029-02-28',
    ])
  })

  it('reads the start day in the time zone of the payment', () => {
    // the 31st in Zurich, the 30th in UTC
    const start = new Date('2026-01-30T23:30:00.000Z')
    const rule = recurrenceRule(recurrence({}), start, 'Europe/Zurich')

    expect(
      days(occurrencesFrom(start, rule, 2, 'Europe/Zurich'), 'Europe/Zurich'),
    ).toEqual(['2026-01-31', '2026-02-28'])
  })

  it('pays on the same weekday of the same week of every month', () => {
    // the third Thursday
    const rule = recurrenceRule(
      recurrence({ monthlyBy: 'weekday' }),
      JANUARY,
      'UTC',
    )

    expect(days(occurrencesFrom(JANUARY, rule, 3, 'UTC'), 'UTC')).toEqual([
      '2026-01-15',
      '2026-02-19',
      '2026-03-19',
    ])
  })

  it('pays on the last weekday of every month for a start in the fifth week', () => {
    // the fifth and last Thursday of January
    const start = new Date('2026-01-29T10:00:00.000Z')
    const rule = recurrenceRule(
      recurrence({ monthlyBy: 'weekday' }),
      start,
      'UTC',
    )

    expect(days(occurrencesFrom(start, rule, 3, 'UTC'), 'UTC')).toEqual([
      '2026-01-29',
      '2026-02-26',
      '2026-03-26',
    ])
  })

  it('follows the start date of a monthly recurrence', () => {
    const monthly = recurrence({ monthlyBy: 'weekday' })
    const later = new Date('2026-01-22T10:00:00.000Z')

    expect(recurrenceRule(monthly, later, 'UTC')).not.toBe(
      recurrenceRule(monthly, JANUARY, 'UTC'),
    )
  })

  it('pays on the until date, but not after it', () => {
    // 09:00 in Zurich on the 1st of every month
    const start = new Date('2026-01-01T08:00:00.000Z')
    const rule = recurrenceRule(
      recurrence({ ending: 'until', until: '2026-03-01' }),
      start,
      'Europe/Zurich',
    )

    expect(
      days(occurrencesFrom(start, rule, 5, 'Europe/Zurich'), 'Europe/Zurich'),
    ).toEqual(['2026-01-01', '2026-02-01', '2026-03-01'])
  })

  it('pays as many times as the count', () => {
    const rule = recurrenceRule(
      recurrence({ ending: 'count', count: 2 }),
      JANUARY,
      'UTC',
    )

    expect(occurrencesFrom(JANUARY, rule, 5, 'UTC')).toHaveLength(2)
  })
})

describe('reading a recurrence rule', () => {
  it.each([
    ['FREQ=DAILY', 'UTC'],
    ['FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH', 'UTC'],
    ['FREQ=MONTHLY;COUNT=12', 'UTC'],
    ['FREQ=MONTHLY;BYDAY=3TH', 'UTC'],
    ['FREQ=YEARLY;UNTIL=20300115T225959Z', 'Europe/Zurich'],
    ['FREQ=MONTHLY;UNTIL=20300116T181459Z', 'Asia/Kathmandu'],
  ])('builds %s again from what it reads', (rule, zone) => {
    const read = parseRecurrence(rule, JANUARY, zone)

    expect(read).not.toBeNull()
    expect(recurrenceRule(read!, JANUARY, zone)).toBe(rule)
  })

  it('reads the until date in the time zone of the payment', () => {
    expect(
      parseRecurrence(
        'FREQ=YEARLY;UNTIL=20300115T225959Z',
        JANUARY,
        'Europe/Zurich',
      )?.until,
    ).toBe('2030-01-15')
  })

  it.each([
    // the form never writes these
    'FREQ=HOURLY',
    'FREQ=MONTHLY;BYMONTHDAY=1,15',
    'FREQ=YEARLY;UNTIL=20300115',
    'FREQ=MONTHLY;COUNT=2;UNTIL=20300115T225959Z',
    'FREQ=DAILY;INTERVAL=0',
    'FREQ=DAILY;COUNT=0',
    // these would pay on other days, starting on the 31st
    'FREQ=MONTHLY',
    'FREQ=MONTHLY;BYDAY=3TH',
  ])('refuses %s, which the form would write differently', (rule) => {
    const start = new Date('2026-01-31T10:00:00.000Z')

    expect(parseRecurrence(rule, start, 'UTC')).toBeNull()
  })
})

describe('normalising a recurrence rule', () => {
  // 00:30 on January 15th in Zurich, still the 14th in UTC
  const ZURICH_15TH = new Date('2026-01-14T23:30:00.000Z')

  const rules: [string, Date, string][] = [
    ['FREQ=MONTHLY;WKST=MO', JANUARY, 'UTC'],
    ['FREQ=YEARLY;WKST=MO', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;COUNT=8;WKST=MO', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;INTERVAL=3;WKST=MO', JANUARY, 'UTC'],
    ['COUNT=3;INTERVAL=1;FREQ=DAILY', JANUARY, 'UTC'],
    ['FREQ=WEEKLY', JANUARY, 'UTC'],
    ['FREQ=WEEKLY;WKST=SU;BYDAY=SU,TH', JANUARY, 'UTC'],
    ['FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,SU;WKST=SU', JANUARY, 'UTC'],
    ['FREQ=WEEKLY;BYMONTHDAY=15,22,1', JANUARY, 'UTC'],
    ['FREQ=WEEKLY;BYDAY=TH,1MO,TH', JANUARY, 'UTC'],
    ['FREQ=YEARLY;BYWEEKNO=5,6;BYDAY=MO;WKST=SU', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;BYMONTHDAY=15', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;BYMONTHDAY=15', ZURICH_15TH, 'Europe/Zurich'],
    ['FREQ=MONTHLY;BYMONTHDAY=015', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;BYMONTHDAY=15;BYDAY=TH', JANUARY, 'UTC'],
    ['FREQ=MONTHLY;BYMONTHDAY=31', new Date('2026-01-31T10:00:00.000Z'), 'UTC'],
    ['FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=15', JANUARY, 'UTC'],
    ['FREQ=YEARLY;BYMONTH=6;BYMONTHDAY=15', JANUARY, 'UTC'],
    ['FREQ=YEARLY;BYMONTH=1,6', JANUARY, 'UTC'],
    ['FREQ=YEARLY;BYMONTHDAY=15', JANUARY, 'UTC'],
    ['FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=15,20', JANUARY, 'UTC'],
    [
      'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29',
      new Date('2028-02-29T10:00:00.000Z'),
      'UTC',
    ],
    ['FREQ=MONTHLY', new Date('2026-01-30T10:00:00.000Z'), 'UTC'],
    ['FREQ=WEEKLY;INTERVAL=2;WKST=SU', JANUARY, 'UTC'],
    ['RRULE:FREQ=WEEKLY;COUNT=3;INTERVAL=1', JANUARY, 'UTC'],
    ['FREQ=WEEKLY;byday=MO', JANUARY, 'UTC'],
  ]

  it.each(rules)('keeps every occurrence of %s', (rule, start, zone) => {
    expect(
      occurrencesFrom(start, normaliseRule(rule, start, zone), 60, zone),
    ).toEqual(occurrencesFrom(start, rule, 60, zone))
  })

  it.each(rules)(
    'gives the same rule again when normalising %s twice',
    (rule, start, zone) => {
      const once = normaliseRule(rule, start, zone)

      expect(normaliseRule(once, start, zone)).toBe(once)
    },
  )

  it.each<[string, Date, string, Partial<Recurrence>]>([
    ['FREQ=MONTHLY;WKST=MO', JANUARY, 'UTC', { frequency: 'monthly' }],
    ['FREQ=YEARLY;WKST=MO', JANUARY, 'UTC', { frequency: 'yearly' }],
    [
      'FREQ=MONTHLY;COUNT=8;WKST=MO',
      JANUARY,
      'UTC',
      { frequency: 'monthly', ending: 'count', count: 8 },
    ],
    [
      'FREQ=MONTHLY;INTERVAL=3;WKST=MO',
      JANUARY,
      'UTC',
      { frequency: 'monthly', interval: 3 },
    ],
    [
      'COUNT=3;INTERVAL=1;FREQ=DAILY',
      JANUARY,
      'UTC',
      { frequency: 'daily', interval: 1, ending: 'count', count: 3 },
    ],
    ['FREQ=WEEKLY', JANUARY, 'UTC', { frequency: 'weekly', weekdays: ['TH'] }],
    [
      'FREQ=WEEKLY;WKST=SU;BYDAY=SU,TH',
      JANUARY,
      'UTC',
      { frequency: 'weekly', weekdays: ['TH', 'SU'] },
    ],
    [
      'FREQ=MONTHLY;BYMONTHDAY=15',
      ZURICH_15TH,
      'Europe/Zurich',
      { frequency: 'monthly', monthlyBy: 'day' },
    ],
    [
      'FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=15',
      JANUARY,
      'UTC',
      { frequency: 'yearly' },
    ],
  ])(
    'reads %s as the recurrence the form edits',
    (rule, start, zone, expected) => {
      expect(parseRecurrence(rule, start, zone)).toMatchObject(expected)
    },
  )

  it.each([
    // the week starts on Sunday, which moves the weeks paid every other week
    'FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,SU;WKST=SU',
    'FREQ=MONTHLY;BYMONTHDAY=015',
    'FREQ=YEARLY;BYMONTH=6;BYMONTHDAY=15',
    'FREQ=YEARLY;BYMONTHDAY=15',
  ])('refuses %s, because the form cannot write it', (rule) => {
    expect(parseRecurrence(rule, JANUARY, 'UTC')).toBeNull()
  })
})

describe('a new recurrence', () => {
  it('pays on the weekday of the start date once it is made weekly', () => {
    // a Thursday
    expect(startingRecurrence(JANUARY, 'UTC').weekdays).toEqual(['TH'])
  })
})
