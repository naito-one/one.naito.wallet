import { and, eq, gt, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import { reportFailure } from '../stats/stats.service'
import { createHmac } from 'node:crypto'
import { db, type Executor } from '../db/database'
import { storeCancellations, storeSubscriptions, users } from '../db/schema'
import { foldedPaidUntil } from '../lib/paidUntil'
import { GRACE_PERIOD, type StoreName } from '../lib/shared'
import { appleConfigured, readAppleSubscription } from './apple'
import { jwsPayload, StoreError, type StoreSubscription } from './errors'
import {
  acknowledgeGoogleSubscription,
  cancelGoogleSubscription,
  googleConfigured,
  readGoogleSubscription,
  type GoogleSubscription,
} from './google'
import { StoreAccountKey } from './secrets'

/**
 * Get the token the store purchases of `userId` carry, as a UUID, which Apple requires
 *
 * Derived rather than stored, so it exists for no account that never bought through a store. The stores can't link it to the account without `StoreAccountKey`
 */
export function accountToken(userId: string): string {
  const hex = createHmac('sha256', StoreAccountKey())
    .update(userId)
    .digest('hex')
  // version 8, for a UUID whose bits we define, and the RFC 9562 variant
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/**
 * Returns true if we can read the subscriptions of `store`
 */
export function storeConfigured(store: StoreName): boolean {
  let keyed: boolean
  try {
    keyed = Boolean(StoreAccountKey())
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    keyed = false
  }
  return keyed && (store === 'google' ? googleConfigured() : appleConfigured())
}

/**
 * Get a subscription from its store, by any id the app or a notification gives
 *
 * @param sandbox True for an Apple purchase made in the sandbox. Google ignores it
 * @throws StoreError when the store fails
 */
async function readSubscription(
  store: StoreName,
  id: string,
  sandbox: boolean,
): Promise<StoreSubscription | GoogleSubscription | undefined> {
  return store === 'google'
    ? readGoogleSubscription(id)
    : readAppleSubscription(id, sandbox)
}

/**
 * Count a store subscription towards the paid time of `userId`. The app calls it after a purchase, and again at every start, which also catches up on notifications we missed
 *
 * The first claim of a subscription needs the purchase to carry the token of `userId`, or no token at all. After that, only the account that claimed it can claim it again, until that account is deleted. The next account claiming it then gets it, whatever its token
 *
 * - `claimed`: the subscription counts for `userId`
 * - `expired`: the subscription no longer pays. We only store its end if `userId` claimed it before
 * - `other_account`: the subscription belongs to another account
 * - `not_found`: the store doesn't know it, or `userId` no longer exists
 * - `off`: the server can't read the subscriptions of `store`
 *
 * @param sandbox True for an Apple purchase made in the sandbox. Google ignores it
 * @throws StoreError when the store fails
 */
export async function claimSubscription(
  userId: string,
  store: StoreName,
  id: string,
  sandbox = false,
): Promise<'claimed' | 'expired' | 'other_account' | 'not_found' | 'off'> {
  if (!storeConfigured(store)) {
    return 'off'
  }
  const subscription = await readSubscription(store, id, sandbox)
  if (!subscription) {
    return 'not_found'
  }
  const result = await db.transaction(async (tx) => {
    // the cleanup deletes an expired account under the same lock, so it can't delete one we are crediting
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for('share')
    if (!user) {
      return 'not_found'
    }
    const [stored] = await tx
      .select({ userId: storeSubscriptions.userId })
      .from(storeSubscriptions)
      .where(eq(storeSubscriptions.id, subscription.id))
      .for('update')
    if (stored) {
      // the row of a deleted account has no account
      if (stored.userId !== null && stored.userId !== userId) {
        return 'other_account'
      }
    } else if (
      subscription.token !== null &&
      subscription.token !== accountToken(userId)
    ) {
      return 'other_account'
    }
    const ended = subscription.expiresAt <= new Date()
    if (stored?.userId !== userId && ended) {
      return 'expired'
    }
    // a subscription we already store follows the store down too. a refund whose notification we missed still ends it
    const [claimed] = await tx
      .insert(storeSubscriptions)
      .values({
        id: subscription.id,
        store,
        userId,
        expiresAt: subscription.expiresAt,
        renews: subscription.renews,
      })
      .onConflictDoUpdate({
        target: storeSubscriptions.id,
        set: {
          userId,
          expiresAt: subscription.expiresAt,
          renews: subscription.renews,
        },
        setWhere: or(
          isNull(storeSubscriptions.userId),
          eq(storeSubscriptions.userId, userId),
        ),
      })
      .returning({ id: storeSubscriptions.id })
    // nothing locks a subscription no account claimed, so another account can store it after we looked
    if (!claimed) {
      return 'other_account'
    }
    if (ended) {
      return 'expired'
    }
    if (stored && stored.userId === null) {
      // deleting its account queued the Google subscription for cancellation. Its new account wants it to renew
      await tx
        .delete(storeCancellations)
        .where(eq(storeCancellations.purchaseToken, subscription.id))
    }
    await tx.update(users).set({ createdAt: null }).where(eq(users.id, userId))
    return 'claimed'
  })
  if (
    result === 'claimed' &&
    'acknowledged' in subscription &&
    !subscription.acknowledged
  ) {
    try {
      await acknowledgeGoogleSubscription(subscription.id)
    } catch (err) {
      // the app claims again at its next start, within the 3 days Google gives
      reportFailure('Failed to acknowledge a Google Play subscription', err)
    }
  }
  return result
}

/**
 * Update the end and the renewal of a subscription we store from its store. We never ask the store about a subscription we don't store
 *
 * @throws StoreError when the store fails
 */
async function refreshSubscription(
  store: StoreName,
  id: string,
  sandbox = false,
) {
  const [stored] = await db
    .select({ id: storeSubscriptions.id })
    .from(storeSubscriptions)
    .where(
      and(eq(storeSubscriptions.id, id), eq(storeSubscriptions.store, store)),
    )
  if (!stored || !storeConfigured(store)) {
    return
  }
  const subscription = await readSubscription(store, id, sandbox)
  if (!subscription) {
    return
  }
  await db
    .update(storeSubscriptions)
    .set({ expiresAt: subscription.expiresAt, renews: subscription.renews })
    .where(eq(storeSubscriptions.id, id))
}

/**
 * Handle a real-time developer notification from Google Play, pushed by Pub/Sub
 *
 * We only read the purchase token from it, and ask Google for the rest, so a forged notification changes nothing
 *
 * @throws StoreError when Google fails, so Pub/Sub pushes the notification again
 */
export async function handleGoogleNotification(body: Buffer) {
  let purchaseToken: unknown
  try {
    const push = JSON.parse(body.toString())
    const notification = JSON.parse(
      Buffer.from(push.message.data, 'base64').toString(),
    )
    // a refund or a chargeback comes as a voided purchase
    purchaseToken = (
      notification.subscriptionNotification ??
      notification.voidedPurchaseNotification
    )?.purchaseToken
  } catch {
    return
  }
  if (typeof purchaseToken === 'string') {
    await refreshSubscription('google', purchaseToken)
  }
}

/**
 * Handle an App Store Server Notification V2
 *
 * We only read the original transaction from it, and ask Apple for the rest, so a forged notification changes nothing
 *
 * @throws StoreError when Apple fails, so Apple sends the notification again
 */
export async function handleAppleNotification(body: Buffer) {
  let transaction: {
    originalTransactionId?: unknown
    environment?: unknown
  } | null = null
  try {
    const { signedPayload } = JSON.parse(body.toString())
    const payload = jwsPayload<{ data?: { signedTransactionInfo?: string } }>(
      signedPayload,
    )
    if (payload.data?.signedTransactionInfo) {
      transaction = jwsPayload(payload.data.signedTransactionInfo)
    }
  } catch {
    return
  }
  // a forged payload can decode to null
  if (typeof transaction?.originalTransactionId === 'string') {
    await refreshSubscription(
      'apple',
      transaction.originalTransactionId,
      transaction.environment === 'Sandbox',
    )
  }
}

/**
 * Move every store subscription that ended more than `GRACE_PERIOD` ago into its account's `paidUntil`, and delete it, so we don't keep the link to the store's records
 *
 * The wait keeps the moved date plus the web grace period in the past, so moving it never syncs the account again
 */
export async function foldEndedSubscriptions(executor: Executor) {
  const cutoff = new Date(Date.now() - GRACE_PERIOD)
  // the accounts first, in the order a claim locks them, so the two can't deadlock
  await executor
    .select({ id: users.id })
    .from(users)
    .where(
      inArray(
        users.id,
        executor
          .select({ userId: storeSubscriptions.userId })
          .from(storeSubscriptions)
          .where(lt(storeSubscriptions.expiresAt, cutoff)),
      ),
    )
    .for('update')
  const ended = await executor
    .delete(storeSubscriptions)
    .where(lt(storeSubscriptions.expiresAt, cutoff))
    .returning({
      userId: storeSubscriptions.userId,
      expiresAt: storeSubscriptions.expiresAt,
    })
  for (const { userId, expiresAt } of ended) {
    // the subscription of a deleted account has no account to credit
    if (userId === null) {
      continue
    }
    await executor
      .update(users)
      .set({
        // GREATEST skips a null `paid_until`
        paidUntil: sql`GREATEST(${users.paidUntil}, ${foldedPaidUntil(expiresAt).toISOString()}::timestamptz)`,
      })
      .where(eq(users.id, userId))
  }
}

/**
 * Queue the Google Play subscriptions of `userId` that still renew, so we cancel them once the account is deleted
 *
 * Apple lets nobody but the user cancel a subscription, so the app warns them before they delete their account
 *
 * @returns The queued purchase tokens
 */
export async function queueCancellations(
  executor: Executor,
  userId: string,
): Promise<string[]> {
  const running = await executor
    .select({ id: storeSubscriptions.id })
    .from(storeSubscriptions)
    .where(
      and(
        eq(storeSubscriptions.userId, userId),
        eq(storeSubscriptions.store, 'google'),
        gt(storeSubscriptions.expiresAt, new Date()),
      ),
    )
  const tokens = running.map(({ id }) => id)
  if (tokens.length > 0) {
    await executor
      .insert(storeCancellations)
      .values(tokens.map((purchaseToken) => ({ purchaseToken })))
      .onConflictDoNothing()
  }
  return tokens
}

/**
 * Cancel the queued Google Play subscriptions, at Google and then from the queue
 *
 * @param tokens Only cancel these, if they are queued. Without it, we cancel every queued subscription
 * @returns The purchase tokens Google failed to cancel. They stay in the queue for the next try
 */
export async function cancelQueuedSubscriptions(
  tokens?: string[],
): Promise<string[]> {
  const queued = await db
    .select({ purchaseToken: storeCancellations.purchaseToken })
    .from(storeCancellations)
    .where(tokens && inArray(storeCancellations.purchaseToken, tokens))
  const failed: string[] = []
  for (const { purchaseToken } of queued) {
    try {
      await cancelGoogleSubscription(purchaseToken)
      await db
        .delete(storeCancellations)
        .where(eq(storeCancellations.purchaseToken, purchaseToken))
    } catch (err) {
      reportFailure(
        'Failed to cancel the Google Play subscription of a deleted account',
        err,
      )
      if (err instanceof StoreError && err.permanent) {
        // such as a subscription Google no longer knows. trying again gets the same answer
        await db
          .delete(storeCancellations)
          .where(eq(storeCancellations.purchaseToken, purchaseToken))
      } else {
        failed.push(purchaseToken)
      }
    }
  }
  return failed
}
