import { describe, expect, it } from 'vitest'
import {
  convertMoney,
  editTransfer,
  rateBetween,
  rateText,
  toRate,
  type TransferAmounts,
  type TransferField,
} from './rates'

// the form starts with the rate set, and computes the received amount
const fresh: TransferAmounts = {
  amount: null,
  toAmount: null,
  rate: 0.5,
  edited: ['toAmount', 'amount', 'rate'],
}

function typed(...edits: [TransferField, number | null][]): TransferAmounts {
  return edits.reduce(
    (fields, [field, value]) =>
      editTransfer(fields, field, value, { amount: 2, toAmount: 2 }),
    fresh,
  )
}

describe('the rate between two accounts', () => {
  it('is the ratio of their rates, without float noise', () => {
    expect(rateBetween('0.9964', '1.06')).toBe(0.94)
  })
})

describe('converting an amount', () => {
  it('multiplies it by the ratio of the rates', () => {
    expect(convertMoney('-100', '1', '4')).toBe('-25')
  })
})

describe('a stored rate', () => {
  it('keeps 12 significant digits', () => {
    expect(toRate(2 / 3)).toBe('0.666666666667')
    expect(toRate(60000 / 7)).toBe('8571.42857143')
    expect(toRate(1 / 60000000)).toBe('0.0000000166666666667')
  })
})

describe('a rate in a field', () => {
  it('shows at most 9 decimals, without trailing zeros', () => {
    expect(rateText(1 / 78000)).toBe('0.000012821')
    expect(rateText(2 / 3)).toBe('0.666666667')
    expect(rateText(1.5)).toBe('1.5')
  })

  it('reads a rate typed with a comma', () => {
    expect(rateText('0,00001282')).toBe('0.00001282')
  })
})

describe('the fields of a transfer between currencies', () => {
  it('computes the received amount from the sent amount and the rate', () => {
    expect(typed(['amount', 100])).toMatchObject({ amount: 100, toAmount: 50 })
  })

  it('computes the sent amount from a received amount typed first', () => {
    expect(typed(['toAmount', 30])).toMatchObject({ amount: 60, toAmount: 30 })
  })

  it('computes the field the user changed longest ago from the two others', () => {
    expect(typed(['amount', 100], ['toAmount', 40])).toMatchObject({
      rate: 0.4,
    })
    expect(
      typed(['amount', 100], ['toAmount', 40], ['amount', 80]),
    ).toMatchObject({ amount: 80, toAmount: 40, rate: 0.5 })
    expect(
      typed(['amount', 100], ['toAmount', 40], ['rate', 0.8]),
    ).toMatchObject({ amount: 50, toAmount: 40, rate: 0.8 })
    expect(
      typed(['amount', 100], ['rate', 0.8], ['toAmount', 40]),
    ).toMatchObject({ amount: 50, toAmount: 40, rate: 0.8 })
  })

  it('rounds a computed amount to the decimals of its currency', () => {
    expect(typed(['rate', 1 / 3], ['amount', 10])).toMatchObject({
      toAmount: 3.33,
    })
    expect(
      editTransfer(fresh, 'amount', 10, { amount: 2, toAmount: 8 }),
    ).toMatchObject({ toAmount: 5 })
    expect(
      editTransfer({ ...fresh, rate: 1 / 3 }, 'amount', 10, {
        amount: 2,
        toAmount: 8,
      }),
    ).toMatchObject({ toAmount: 3.33333333 })
  })

  it('computes a field the user emptied once another field changes', () => {
    expect(
      typed(
        ['amount', 100],
        ['toAmount', 40],
        ['toAmount', null],
        ['amount', 10],
      ),
    ).toMatchObject({ amount: 10, toAmount: 4 })
  })
})
