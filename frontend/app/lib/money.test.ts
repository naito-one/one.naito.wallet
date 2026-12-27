import { describe, expect, it } from 'vitest'
import {
  addMoney,
  calculationResult,
  divideMoney,
  formatMoney,
  isZeroMoney,
  moneySign,
  readAmount,
  readDecimal,
  subtractMoney,
  toMoney,
  type Money,
} from './money'

// amounts come back from the arithmetic with the 18 decimals of the columns
function scaled(text: string): Money {
  const [whole, decimals = ''] = text.split('.')
  return `${whole}.${decimals.padEnd(18, '0')}`
}

describe('exact arithmetic', () => {
  it('adds two amounts without float rounding errors', () => {
    expect(addMoney('0.1', '0.2')).toBe(scaled('0.3'))
    expect(
      addMoney('1000000000000.000000000000000001', '0.000000000000000002'),
    ).toBe('1000000000000.000000000000000003')
  })

  it('subtracts past zero into a negative amount', () => {
    expect(subtractMoney('20', '50.5')).toBe(scaled('-30.5'))
    expect(subtractMoney('-5', '-5')).toBe(scaled('0'))
  })

  it('refuses an amount with more decimals than the columns hold', () => {
    expect(() => addMoney('1.0000000000000000005', '0')).toThrow()
  })

  it('refuses what is not an amount at all', () => {
    expect(() => addMoney('', '0')).toThrow()
    expect(() => addMoney('twenty', '0')).toThrow()
    expect(() => addMoney('1e4', '0')).toThrow()
  })
})

describe('zero', () => {
  it('is recognised however many decimals it is written with', () => {
    expect(isZeroMoney('0')).toBe(true)
    expect(isZeroMoney(scaled('0'))).toBe(true)
    expect(isZeroMoney('-0.0000')).toBe(true)
  })

  it('is not the smallest amount the columns can hold', () => {
    expect(isZeroMoney('0.000000000000000001')).toBe(false)
    expect(isZeroMoney('-0.000000000000000001')).toBe(false)
  })
})

describe('moneySign', () => {
  it('returns the sign of an amount', () => {
    expect(moneySign('12')).toBe(1)
    expect(moneySign('-12')).toBe(-1)
    expect(moneySign('0')).toBe(0)
  })

  it('is exact for the smallest amount the columns can hold', () => {
    expect(moneySign('0.000000000000000001')).toBe(1)
    expect(moneySign('-0.000000000000000001')).toBe(-1)
  })

  it('returns 0 for a negative zero', () => {
    expect(moneySign('-0.0000')).toBe(0)
  })
})

describe('divideMoney', () => {
  it('rounds to the decimals the columns hold', () => {
    expect(divideMoney('100', 3)).toBe('33.333333333333333333')
    expect(divideMoney('-100', 3)).toBe('-33.333333333333333333')
  })

  it('rounds a half away from zero', () => {
    expect(divideMoney('0.000000000000000001', 2)).toBe('0.000000000000000001')
    expect(divideMoney('-0.000000000000000001', 2)).toBe(
      '-0.000000000000000001',
    )
  })

  it('divides by a fractional count, such as days across a clock change', () => {
    expect(divideMoney('10', 2.5)).toBe(scaled('4'))
  })

  it('returns zero when dividing by zero', () => {
    expect(divideMoney('100', 0)).toBe(scaled('0'))
  })
})

describe('a typed number', () => {
  it('reads a dot or a comma as decimal mark', () => {
    expect(readDecimal('1.5')).toBe('1.5')
    expect(readDecimal('0,00001234')).toBe('0.00001234')
  })

  it('drops the thousands separators around the last mark', () => {
    expect(readDecimal('1,234.56')).toBe('1234.56')
    expect(readDecimal('1.234.567,89')).toBe('1234567.89')
    expect(readDecimal("1'234.50")).toBe('1234.50')
    expect(readDecimal('1 234,5')).toBe('1234.5')
  })

  it('reads a mark written several times as thousands separators', () => {
    expect(readDecimal('1,234,567')).toBe('1234567')
  })

  it('reads a number still being typed', () => {
    expect(readDecimal('12.')).toBe('12')
    expect(readDecimal('-,5')).toBe('-0.5')
  })

  it('refuses what is not a number', () => {
    expect(readDecimal('')).toBeNull()
    expect(readDecimal('-')).toBeNull()
    expect(readDecimal('abc')).toBeNull()
  })
})

describe('a typed amount', () => {
  it('reads a single number as it is', () => {
    expect(readAmount('1,234.50')).toBe('1234.50')
    expect(readAmount('-5')).toBe('-5')
  })

  it.each([
    ['4.5+12+6', '22.5'],
    ['30.35-12-1.2', '17.15'],
    ['12/3', '4'],
    ['0.1 + 0.2', '0.3'],
    ['4,5+1', '5.5'],
    ['-5+8', '3'],
    ['5*-3', '-15'],
    ['6×2÷3−1', '3'],
  ])('calculates %s', (text, result) => {
    expect(readAmount(text)).toBe(result)
  })

  it('multiplies and divides before it adds and subtracts', () => {
    expect(readAmount('10-2*3+8/4')).toBe('6')
  })

  it('rounds only the final result', () => {
    expect(readAmount('10/3*3')).toBe('10')
  })

  it('ignores an operator at the end', () => {
    expect(readAmount('4.5+12+')).toBe('16.5')
  })

  it('refuses what it cannot calculate', () => {
    for (const text of ['', '-', '12/0', '4++', '*5', '4+abc']) {
      expect(readAmount(text)).toBeNull()
    }
  })
})

describe('the result shown next to a field', () => {
  it('is rounded to the decimals of the currency', () => {
    expect(calculationResult('10/3', 2)).toBe('3.33')
  })

  it('is left out for a single number', () => {
    expect(calculationResult('12.50', 2)).toBeNull()
  })
})

describe('an amount to store', () => {
  it('keeps every decimal it has when given no decimals', () => {
    expect(toMoney('0.123456789012345678')).toBe('0.123456789012345678')
    expect(toMoney('1234.50')).toBe('1234.50')
  })

  it('rounds to the decimals of its currency, half away from zero', () => {
    expect(toMoney('1.235', 2)).toBe('1.24')
    expect(toMoney('-1.235', 2)).toBe('-1.24')
    expect(toMoney('1.5', 0)).toBe('2')
    expect(toMoney('1.2', 2)).toBe('1.2')
  })

  it('reads a number without its float noise', () => {
    expect(toMoney(0.1 + 0.2, 2)).toBe('0.30')
    expect(toMoney(1.2345e-7)).toBe('0.00000012345')
    expect(toMoney(-35.45)).toBe('-35.45')
  })

  it('reads a typed amount with a plus sign or without a leading zero', () => {
    expect(toMoney('+5')).toBe('5')
    expect(toMoney('.5')).toBe('0.5')
  })

  it('reads an amount written with an exponent', () => {
    expect(toMoney('1e5')).toBe('100000')
    expect(toMoney('-2.5E-3', 3)).toBe('-0.003')
  })

  it('refuses what is not an amount', () => {
    expect(() => toMoney('twelve')).toThrow()
    expect(() => toMoney(Number.NaN)).toThrow()
  })
})

describe('a formatted amount', () => {
  it('shows exactly the decimals of its currency', () => {
    expect(formatMoney('1234.5', 'USD', 2, 'en')).toBe('$1,234.50')
    expect(formatMoney('1234.5', 'JPY', 0, 'en')).toBe('¥1,235')
    expect(formatMoney('1.5', 'USD', 3, 'en')).toBe('$1.500')
  })

  it('shows no minus sign on an amount that rounds to zero', () => {
    expect(formatMoney('-0.001', 'USD', 2, 'en')).toBe('$0.00')
  })

  it('keeps all 18 decimals exact', () => {
    expect(formatMoney('1.123456789012345678', 'ETH', 18, 'en')).toBe(
      '1.123456789012345678 ETH',
    )
  })

  it('writes a currency the browser does not know after the amount', () => {
    expect(formatMoney('-0.00012345', '₿', 8, 'en')).toBe('-0.00012345 ₿')
    expect(formatMoney(1000, 'USDT', 2, 'en')).toBe('1,000.00 USDT')
  })
})
