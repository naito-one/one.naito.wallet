import { DateTime } from 'luxon'
import { computed, shallowRef } from 'vue'
import type { StreamInOut, users } from './client'
import { NetworkError } from './errors'
import { ACCOUNT_RETENTION, NEVER_PAID_RETENTION } from './shared'
import {
  authenticatedClient,
  checkSession,
  lockedSession,
  session,
} from './session'
import { backoff, DEFAULT_RETRY_DELAY } from '../sync/engine'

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
 * When the cleanup deletes the account, unless a payment arrives first. Null for an active account, and until the server answers
 */
export const deletionDate = computed(() => {
  const value = subscription.value
  if (!value || value.active) {
    return null
  }
  const expired = value.paidUntil
    ? new Date(new Date(value.paidUntil).getTime() + ACCOUNT_RETENTION)
    : // only a payment clears `createdAt`, and it sets `paidUntil`
      new Date(new Date(value.createdAt!).getTime() + NEVER_PAID_RETENTION)
  if (!value.depositsExpireOn) {
    return expired
  }
  // a deposit may be a payment on its way. the cleanup keeps the account until the day after the deposit expires
  const held = DateTime.fromISO(value.depositsExpireOn, { zone: 'utc' })
    .plus({ days: 1 })
    .toJSDate()
  return held > expired ? held : expired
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
 * The user of the stored session, locked or not. A locked session has a subscription too
 */
function sessionUserId(): string | undefined {
  return (session.value ?? lockedSession.value)?.userId
}

/**
 * Ask the server again. Keeps the last answer while the server can't be reached
 */
export async function refreshSubscription() {
  const userId = sessionUserId()
  if (!userId) {
    subscription.value = null
    return
  }
  try {
    const current = await authenticatedClient().users.getCurrent()
    // the user may have logged out while we waited
    if (sessionUserId() === userId) {
      subscription.value = current
    }
  } catch (err) {
    if (!(err instanceof NetworkError)) {
      throw err
    }
  }
}

/**
 * Set `subscription` to every answer the server pushes for `userId`, until the returned function is called. Reconnects after a backoff when the connection drops
 */
export function followSubscription(userId: string): () => void {
  let stopped = false
  let stream: StreamInOut<void, users.CurrentUser> | undefined
  let wake = () => {}
  // returns false once stopped, true after `delay` ms otherwise
  const waited = (delay: number) =>
    new Promise<boolean>((resolve) => {
      wake = () => resolve(false)
      setTimeout(() => resolve(!stopped), delay)
    })

  void (async () => {
    let failures = 0
    while (await waited(backoff(failures, DEFAULT_RETRY_DELAY))) {
      let received = false
      try {
        stream = await authenticatedClient().users.watchCurrent()
        if (stopped) {
          stream.close()
        }
        for await (const current of stream) {
          received = true
          failures = 0
          // a message may arrive between logging out and closing the stream
          if (!stopped && sessionUserId() === userId) {
            subscription.value = current
          }
        }
      } catch (err) {
        console.error('The subscription stream failed', err)
      }
      // the browser hides why a WebSocket was refused, so a stream that closes before its first message may mean the session ended. checkSession logs the user out then, which stops us
      if (!received && !stopped) {
        await checkSession().catch((err) =>
          console.error('Failed to check the session', err),
        )
      }
      failures++
    }
  })()

  return () => {
    stopped = true
    stream?.close()
    wake()
  }
}
