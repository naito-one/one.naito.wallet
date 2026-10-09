import { describe, expect, it } from 'vitest'
import { addMoney, isZeroMoney, moneySign, subtractMoney } from './money'

describe('exact arithmetic', () => {
  it('adds two amounts without the drift a float would have', () => {
    expect(addMoney('0.1000', '0.2000')).toBe('0.3000')
    expect(addMoney('1000000000000.0001', '0.0002')).toBe('1000000000000.0003')
  })

  it('subtracts past zero into a negative amount', () => {
    expect(subtractMoney('20.0000', '50.5000')).toBe('-30.5000')
    expect(subtractMoney('-5.0000', '-5.0000')).toBe('0.0000')
  })

  it('adds a negative amount to a positive one', () => {
    expect(addMoney('-20.2500', '0.2500')).toBe('-20.0000')
  })

  it('reads an amount written with fewer decimals than the column holds', () => {
    expect(addMoney('0', '1.5')).toBe('1.5000')
    expect(subtractMoney('-0.1', '0')).toBe('-0.1000')
  })

  it('refuses an amount with more decimals than the column holds', () => {
    expect(() => addMoney('1.00005', '0')).toThrow()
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
    expect(isZeroMoney('0.0000')).toBe(true)
    expect(isZeroMoney('-0.0000')).toBe(true)
  })

  it('is not the smallest amount the column can hold', () => {
    expect(isZeroMoney('0.0001')).toBe(false)
    expect(isZeroMoney('-0.0001')).toBe(false)
  })
})

describe('moneySign', () => {
  it('says which side of zero an amount is on', () => {
    expect(moneySign('12.0000')).toBe(1)
    expect(moneySign('-12.0000')).toBe(-1)
    expect(moneySign('0.0000')).toBe(0)
  })

  it('reads the smallest amount the column can hold as either side of zero', () => {
    // a float would round these to zero, which is why the sign is read off the decimal string
    expect(moneySign('0.0001')).toBe(1)
    expect(moneySign('-0.0001')).toBe(-1)
  })

  it('reads a zero written as negative as zero', () => {
    expect(moneySign('-0.0000')).toBe(0)
  })

  it('refuses what is not an amount at all', () => {
    expect(() => moneySign('twenty')).toThrow()
  })
})
