import { describe, expect, it } from 'vitest'
import { parseCurrency } from './currencies'

describe('a currency the user types', () => {
  it('is written like the known currency it matches, whatever the case', () => {
    expect(parseCurrency('chf', [])).toBe('CHF')
  })

  it('is written like a currency the wallet already uses, whatever the case', () => {
    expect(parseCurrency('Sats', ['sats'])).toBe('sats')
  })

  it('can be any text, such as a symbol', () => {
    expect(parseCurrency(' ₿ ', [])).toBe('₿')
    expect(parseCurrency('USDT', [])).toBe('USDT')
  })

  it('is refused when empty or too long', () => {
    expect(parseCurrency('  ', [])).toBeNull()
    expect(parseCurrency('Monopoly money', [])).toBeNull()
  })
})
