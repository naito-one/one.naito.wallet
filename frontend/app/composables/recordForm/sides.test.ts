import { describe, expect, it } from 'vitest'
import { storedSides } from './sides'
import { OUTSIDE } from './state'

const wallet = new Set(['checking', 'savings'])
const inWallet = (id: string) => wallet.has(id)

describe('storedSides', () => {
  it('stores an income or expense on its account alone', () => {
    expect(
      storedSides(
        {
          transfer: false,
          accountId: 'checking',
          toAccountId: 'savings',
          value: '-12.50',
          toValue: undefined,
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: null,
      value: '-12.50',
      toValue: undefined,
    })
  })

  it('stores money from outside the wallet on the receiving account, as money coming in', () => {
    expect(
      storedSides(
        {
          transfer: true,
          accountId: OUTSIDE,
          toAccountId: 'checking',
          value: '-40',
          toValue: undefined,
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: null,
      value: '40',
      toValue: undefined,
    })
  })

  it('stores money sent outside the wallet on the paying account alone', () => {
    expect(
      storedSides(
        {
          transfer: true,
          accountId: 'checking',
          toAccountId: OUTSIDE,
          value: '-40',
          toValue: '35',
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: null,
      value: '-40',
      toValue: undefined,
    })
  })

  it('stores money from another wallet on the receiving account, keeping the other wallet as the other side', () => {
    expect(
      storedSides(
        {
          transfer: true,
          accountId: 'shared',
          toAccountId: 'checking',
          value: '-100',
          toValue: '90',
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: 'shared',
      value: '90',
      toValue: '-100',
    })
  })

  it('stores a transfer from another wallet in the same currency with the amount coming in', () => {
    expect(
      storedSides(
        {
          transfer: true,
          accountId: 'shared',
          toAccountId: 'checking',
          value: '-100',
          toValue: undefined,
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: 'shared',
      value: '100',
      toValue: undefined,
    })
  })

  it('stores a transfer between two accounts of the wallet as the form shows it', () => {
    expect(
      storedSides(
        {
          transfer: true,
          accountId: 'checking',
          toAccountId: 'savings',
          value: '-100',
          toValue: '90',
        },
        inWallet,
      ),
    ).toEqual({
      accountId: 'checking',
      toAccountId: 'savings',
      value: '-100',
      toValue: '90',
    })
  })
})
