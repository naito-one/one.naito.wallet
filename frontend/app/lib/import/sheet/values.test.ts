import { describe, expect, it } from 'vitest'
import {
  guessDateOrder,
  guessDecimal,
  parseAmount,
  parseDate,
  serialToText,
} from './values'

describe('amounts', () => {
  it.each([
    ['-35.45', '.', '-35.45'],
    ["1'234.50", '.', '1234.50'],
    ['1’234.50', '.', '1234.50'],
    ['1 234,50', ',', '1234.50'],
    ['1 234,50', ',', '1234.50'],
    ['1.234,50', ',', '1234.50'],
    ['1,234.50', '.', '1234.50'],
    ['(35.45)', '.', '-35.45'],
    ['35.45-', '.', '-35.45'],
    ['−35.45', '.', '-35.45'],
    ['+5', '.', '5'],
    ['CHF 35.45', '.', '35.45'],
    ['-€12,00', ',', '-12.00'],
    ['$ 1,000', '.', '1000'],
  ] as const)('reads %s with %s as decimal mark', (text, decimal, money) => {
    expect(parseAmount(text, decimal)).toBe(money)
  })

  it('reads a number cell as is', () => {
    expect(parseAmount(-35.45, '.')).toBe('-35.45')
    expect(parseAmount(1100, ',')).toBe('1100')
  })

  it('reads an empty or textual cell as no amount', () => {
    expect(parseAmount(null, '.')).toBeNull()
    expect(parseAmount('', '.')).toBeNull()
    expect(parseAmount('Total', '.')).toBeNull()
    expect(parseAmount('12.34.56', '.')).toBeNull()
  })

  it('takes the decimal mark from a value with both marks', () => {
    expect(guessDecimal(['12', '1.234,50'])).toBe(',')
    expect(guessDecimal(['1,234.50'])).toBe('.')
  })

  it('takes the decimal mark from one followed by one or two digits', () => {
    expect(guessDecimal(['-35,4', '12'])).toBe(',')
    expect(guessDecimal(['-35.45'])).toBe('.')
  })

  it('cannot tell the decimal mark when every mark is followed by three digits', () => {
    expect(guessDecimal(['1,234', '2,500'])).toBeNull()
    expect(guessDecimal(['1.234', '5.000'])).toBeNull()
  })

  it('takes a mark repeated within one value as the thousands separator', () => {
    expect(guessDecimal(['1.234.567'])).toBe(',')
  })

  it('needs no decimal mark for number cells', () => {
    expect(guessDecimal([-35.45, 12, null])).toBe('.')
  })
})

describe('dates', () => {
  const local = (...parts: number[]) =>
    new Date(parts[0]!, parts[1]! - 1, parts[2]!, parts[3] ?? 0, parts[4] ?? 0)

  it.each([
    ['03.11.2026', 'dmy', local(2026, 11, 3)],
    ['3/11/26', 'dmy', local(2026, 11, 3)],
    ['11/03/2026', 'mdy', local(2026, 11, 3)],
    ['2026-11-03', 'dmy', local(2026, 11, 3)],
    ['2026-11-03 09:37', 'mdy', local(2026, 11, 3, 9, 37)],
    ['2026-11-03T09:37:00', 'dmy', local(2026, 11, 3, 9, 37)],
    ['03.11.2026 09:37', 'dmy', local(2026, 11, 3, 9, 37)],
    ['2026/11/03', 'ymd', local(2026, 11, 3)],
    ['3 Nov 2026', 'dmy', local(2026, 11, 3)],
    ['Nov 3, 2026', 'mdy', local(2026, 11, 3)],
    ['3 nov. 2026', 'dmy', local(2026, 11, 3)],
    ['3. März 2026', 'dmy', local(2026, 3, 3)],
  ] as const)('reads %s in %s order', (text, order, date) => {
    expect(parseDate(text, order)).toEqual(date)
  })

  it.each([
    ['2026-12-17T08:36:18.045Z', Date.UTC(2026, 11, 17, 8, 36, 18)],
    ['2026-12-17T09:36:18+01:00', Date.UTC(2026, 11, 17, 8, 36, 18)],
    ['2026-12-17 03:36-0500', Date.UTC(2026, 11, 17, 8, 36)],
    ['17.12.2026 09:36 +01:00', Date.UTC(2026, 11, 17, 8, 36)],
    ['2026-12-17 03:36-05', Date.UTC(2026, 11, 17, 8, 36)],
  ])('reads %s in the time zone it gives', (text, moment) => {
    expect(parseDate(text, 'dmy')?.getTime()).toBe(moment)
  })

  it('refuses a time zone that does not exist', () => {
    expect(parseDate('2026-12-17T08:36+24:00', 'dmy')).toBeNull()
    expect(parseDate('2026-12-17T08:36+01:60', 'dmy')).toBeNull()
    expect(parseDate('2026-02-30T08:36Z', 'dmy')).toBeNull()
    expect(parseDate('2026-12-17T08:36Z30', 'dmy')).toBeNull()
  })

  it('refuses a date that does not exist', () => {
    expect(parseDate('31.02.2026', 'dmy')).toBeNull()
    expect(parseDate('13/13/2026', 'mdy')).toBeNull()
    expect(parseDate('Total', 'dmy')).toBeNull()
    expect(parseDate(null, 'dmy')).toBeNull()
    expect(parseDate(45000, 'dmy')).toBeNull()
  })

  it('takes the day first when a first part is above 12', () => {
    expect(guessDateOrder(['03.11.2026', '28.10.2026'])).toBe('dmy')
  })

  it('takes the month first when a second part is above 12', () => {
    expect(guessDateOrder(['11/03/2026', '10/28/2026'])).toBe('mdy')
  })

  it('cannot tell the order when every part is 12 or below', () => {
    expect(guessDateOrder(['03.11.2026', '02.11.2026'])).toBeNull()
  })

  it('needs no order for dates with the year first', () => {
    expect(guessDateOrder(['2026-11-03', '2026/10/28'])).toBe('ymd')
  })
})

describe('spreadsheet date cells', () => {
  it('reads the calendar day of a serial, whatever the time zone', () => {
    // 2026-11-03 in the 1900 date system
    expect(serialToText(46329, false)).toBe('2026-11-03')
  })

  it('keeps the time of a serial with a fraction', () => {
    expect(serialToText(46329.40069444444, false)).toBe('2026-11-03 09:37')
  })

  it('reads a serial of the 1904 date system', () => {
    expect(serialToText(44867, true)).toBe('2026-11-03')
  })
})
