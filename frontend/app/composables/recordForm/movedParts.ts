import { shareSums } from '~/lib/debts'
import {
  isZeroMoney,
  type Money,
  moneySign,
  negateMoney,
  subtractMoney,
  toMoney,
} from '~/lib/money'
import type { FormState } from './state'

/**
 * Part of the edited record the user moved to another category. It becomes a record of its own on save
 */
export interface MovedPart {
  /**
   * Amount without a sign
   */
  amount: Money
  categoryId: string
}

/**
 * Get an amount without its sign
 */
export function unsigned(value: Money): Money {
  return moneySign(value) < 0 ? negateMoney(value) : value
}

/**
 * Get the amount a moved part has to stay below, so that the rest of the record still covers its debt shares, whether owed to me or paid for me
 */
export function movableAmount(total: Money, shares: Money[]): Money {
  const { same, opposite } = shareSums(total, shares)
  const whole = unsigned(total)
  const [afterOwed, afterPaid] = [same, opposite].map((sum) =>
    subtractMoney(whole, unsigned(sum)),
  ) as [Money, Money]
  return moneySign(subtractMoney(afterOwed, afterPaid)) < 0
    ? afterOwed
    : afterPaid
}

/**
 * Get the value a moved part is stored with
 *
 * It follows the kind the form ends on. When the rest of the record becomes a transfer, the part keeps the direction the record had
 *
 * @param recordValue Value of the edited record before the edit
 * @param decimals Decimals of the account the part is stored on
 */
export function movedPartValue(
  amount: Money,
  kind: FormState['kind'],
  recordValue: Money,
  decimals: number | undefined,
): Money {
  const value = toMoney(amount, decimals)
  const out =
    kind === 'transfer' ? moneySign(recordValue) < 0 : kind === 'expense'
  return out && !isZeroMoney(value) ? negateMoney(value) : value
}
