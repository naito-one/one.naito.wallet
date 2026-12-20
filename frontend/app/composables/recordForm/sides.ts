import { negateMoney, type Money } from '~/lib/money'
import { OUTSIDE } from './state'

/**
 * Accounts and amounts to store: the record's account and value, and the other side's account and value
 *
 * The record is on the account of this wallet. Money coming from outside the wallet or from another wallet is stored on the receiving account, with the sign flipped. A `toValue` left undefined is converted at the accounts' rates
 *
 * @param entry The sides as the form shows them, left to right, with `value` signed by the direction of the money
 * @param inWallet Returns true if the account belongs to this wallet
 */
export function storedSides(
  entry: {
    transfer: boolean
    accountId: string
    toAccountId: string
    value: Money
    toValue: Money | undefined
  },
  inWallet: (accountId: string) => boolean,
): {
  accountId: string
  toAccountId: string | null
  value: Money
  toValue: Money | undefined
} {
  const { accountId, toAccountId, value, toValue } = entry
  if (!entry.transfer) {
    return { accountId, toAccountId: null, value, toValue: undefined }
  }
  if (!inWallet(accountId)) {
    return {
      accountId: toAccountId,
      toAccountId: accountId === OUTSIDE ? null : accountId,
      value: toValue ?? negateMoney(value),
      toValue: toValue === undefined ? undefined : value,
    }
  }
  if (toAccountId === OUTSIDE) {
    return { accountId, toAccountId: null, value, toValue: undefined }
  }
  return { accountId, toAccountId, value, toValue }
}
