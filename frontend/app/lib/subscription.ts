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
 * `sessionStorage` key of `paidUntil` from before the user left to pay on PostFinance. The page they come back to waits for the webhook to change it
 */
const PAID_BEFORE_KEY = 'nt1:wallet:paidBefore'

/**
 * What the server said about the account before a payment. Null if it hadn't answered yet
 */
export type PaidBefore = Pick<users.CurrentUser, 'paidUntil'> | null

export function rememberPaidBefore() {
  const value = subscription.value
  const before: PaidBefore = value && { paidUntil: value.paidUntil }
  try {
    sessionStorage.setItem(PAID_BEFORE_KEY, JSON.stringify(before))
  } catch {
    // without storage, the page we come back to compares with its first answer
  }
}

/**
 * Returns what `rememberPaidBefore` stored and forgets it, so a reload doesn't compare with it again. Null if nothing was stored
 */
export function takePaidBefore(): PaidBefore {
  try {
    const raw = sessionStorage.getItem(PAID_BEFORE_KEY)
    sessionStorage.removeItem(PAID_BEFORE_KEY)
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
