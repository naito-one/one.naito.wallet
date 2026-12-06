import { computed, shallowRef } from 'vue'
import type { users } from './client'
import { NetworkError } from './errors'
import { ACCOUNT_RETENTION, NEVER_PAID_RETENTION } from './shared'
import { authenticatedClient, lockedSession, session } from './session'

/**
 * What the server says about the payments of the stored session's user. Null without a session, and until the server answers
 *
 * A shallow ref, so every answer triggers its watchers, even one equal to the last
 */
export const subscription = shallowRef<users.CurrentUser | null>(null)

/**
 * True if the server says the account has no time paid, the grace period excluded. It can't change who its wallets are shared with or its password then, since both start a key rotation
 *
 * False until the server answers, so a control isn't blocked by a check that hasn't run. The server refuses the change anyway
 */
export const unpaid = computed(() => subscription.value?.paid === false)

/**
 * When the cleanup deletes the account, unless a payment arrives first. Null for an account with lifetime or paid time, and until the server answers
 */
export const deletionDate = computed(() => {
  const value = subscription.value
  if (!value || value.lifetime || value.active) {
    return null
  }
  if (value.paidUntil) {
    return new Date(new Date(value.paidUntil).getTime() + ACCOUNT_RETENTION)
  }
  // only a payment clears `createdAt`, and it sets `paidUntil`
  return new Date(new Date(value.createdAt!).getTime() + NEVER_PAID_RETENTION)
})

/**
 * `sessionStorage` key of the order the user left to pay on the payment provider's page. The page they come back to waits for it to be credited, then confirms it
 */
const ORDER_KEY = 'nt1:wallet:order'

/**
 * A payment the user left to make on the payment provider's page
 */
export interface Order {
  transactionId: string
  /**
   * In centimes
   */
  amount: number
  /**
   * Months between two charges. Null for a single payment
   */
  recurringInterval: number | null
  /**
   * `MONTHLY_PRICE` when the order was placed, in centimes
   */
  monthlyPrice: number
  /**
   * The account's `paidUntil` when the order was placed. Null if it had none, or if the server hadn't answered yet
   */
  previousPaidUntil: string | null
}

export function rememberOrder(order: Order) {
  try {
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    // without storage, the page we come back to can't confirm the order
  }
}

/**
 * Returns what `rememberOrder` stored and forgets it, so a reload doesn't confirm it again. Null if nothing was stored
 */
export function takeOrder(): Order | null {
  try {
    const raw = sessionStorage.getItem(ORDER_KEY)
    sessionStorage.removeItem(ORDER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * Ask the server again. Keeps the last answer while the server can't be reached
 */
export async function refreshSubscription() {
  const userId = (session.value ?? lockedSession.value)?.userId
  if (!userId) {
    subscription.value = null
    return
  }
  try {
    const current = await authenticatedClient().users.getCurrent()
    // the user may have logged out while we waited
    if ((session.value ?? lockedSession.value)?.userId === userId) {
      subscription.value = current
    }
  } catch (err) {
    if (!(err instanceof NetworkError)) {
      throw err
    }
  }
}
