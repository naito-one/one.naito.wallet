import { describe, expect, it } from 'vitest'
import { myPart, sharesError } from '~/lib/debts'
import { moneyToNumber } from '~/lib/money'
import { movableAmount, movedPartValue } from './movedParts'

describe('the amount that can move to another category', () => {
  it('is the whole amount of a record without shares', () => {
    expect(moneyToNumber(movableAmount('-100', []))).toBe(100)
    expect(moneyToNumber(movableAmount('100', []))).toBe(100)
  })

  it.each([
    ['owed to me', ['-40']],
    ['paid for me', ['40']],
    ['both owed to me and paid for me', ['-20', '60']],
  ])('leaves enough on the record for the shares %s', (_, shares) => {
    const movable = moneyToNumber(movableAmount('-100', shares))

    expect(sharesError(String(-100 + movable - 0.01), shares)).toBeNull()
    expect(
      moneyToNumber(myPart(String(-100 + movable - 0.01), shares)),
    ).toBeLessThan(0)
    expect(sharesError(String(-100 + movable + 0.01), shares)).not.toBeNull()
  })

  it('is nothing when someone paid the whole record for me', () => {
    expect(moneyToNumber(movableAmount('-100', ['100']))).toBe(0)
  })
})

describe('the value of a moved part', () => {
  it('follows the kind the form ends on', () => {
    expect(movedPartValue('20', 'expense', '100', 2)).toBe('-20')
    expect(movedPartValue('20', 'income', '-100', 2)).toBe('20')
  })

  it('keeps the direction of the record when its rest becomes a transfer', () => {
    expect(movedPartValue('20', 'transfer', '-100', 2)).toBe('-20')
    expect(movedPartValue('20', 'transfer', '100', 2)).toBe('20')
  })

  it('rounds to the decimals of the account it ends on', () => {
    expect(movedPartValue('20.55', 'expense', '-100', 0)).toBe('-21')
  })
})
