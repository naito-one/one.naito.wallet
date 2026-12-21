import { and, eq, gt, sql, type SQL } from 'drizzle-orm'
import { Duration } from 'luxon'
// type-only import, so the sync registrations never load the database module
import type { Executor } from '../db/database'
import { deposits, sessions, users } from '../db/schema'
import { depositExpiresOn } from '../deposits/deposits.service'
import { paymentsOn } from '../deposits/providers'
import { GRACE_PERIOD, type StoreName } from '../lib/shared'

// apart from users.service.ts, because the sync registrations need it and users.service.ts imports them

/**
 * Extra time we count after the end a store reports, in ms. A renewal can reach us some hours late
 *
 * Store time has no grace period. A store build locks the user out with its paywall, and the stores give their own grace while they retry a payment
 */
const STORE_RENEWAL_MARGIN = Duration.fromObject({ days: 1 }).toMillis()

// plain SQL, because Drizzle leaves the columns of a query on one table unqualified, and `id` would then name the subscription's
const storeUntil = sql`(SELECT MAX(s.expires_at) FROM store_subscriptions s WHERE s.user_id = users.id) + ${sql.raw(String(STORE_RENEWAL_MARGIN))} * interval '1 millisecond'`

/**
 * The end of the time a user paid for: the later of `users.paidUntil` and the end of their store subscriptions plus `STORE_RENEWAL_MARGIN`. Null if they never paid
 *
 * Only for a query selecting from `users`
 */
// GREATEST skips nulls
export const paidUntil =
  sql<Date | null>`GREATEST(users.paid_until, ${storeUntil})`.mapWith(
    users.paidUntil,
  )

/**
 * When the account stops syncing: the later of `users.paidUntil` plus `GRACE_PERIOD`, and the end of its store subscriptions plus `STORE_RENEWAL_MARGIN`. Null if it never paid
 *
 * Only for a query selecting from `users`
 */
export const activeUntil = sql<Date | null>`GREATEST(
  users.paid_until + ${sql.raw(String(GRACE_PERIOD))} * interval '1 millisecond',
  ${storeUntil}
)`.mapWith(users.paidUntil)

/**
 * What a user paid for (docs/security-whitepaper.md, Section 9)
 */
export interface Payment {
  /**
   * End of the time paid for, through the website or a store. Null if the user never paid
   */
  paidUntil: Date | null
  /**
   * When the account stops syncing, grace period included. Null if the user never paid
   */
  activeUntil: Date | null
  /**
   * See `users.readableUntil`
   */
  readableUntil: Date | null
  /**
   * See `users.createdAt`
   */
  createdAt: Date | null
  /**
   * The store of the user's subscription that ends last. Null if they have none
   */
  store: StoreName | null
  /**
   * False if the user cancelled the store subscription that ends last. Null once that subscription ended, or if the user has none
   */
  renews: boolean | null
  /**
   * The last UTC day the cleanup keeps any of the user's deposits, as `YYYY-MM-DD`. Until then, we don't delete the account, even if it expired. Null if the user has no deposit
   */
  depositsExpireOn: string | null
}

/**
 * Get a subquery reading `column` from the user's store subscription that ends last. `column` refers to that subscription as `s`
 *
 * Only for a query selecting from `users`
 */
function lastSubscription(column: SQL) {
  // the id breaks ties, so every column comes from the same row
  return sql`(SELECT ${column} FROM store_subscriptions s WHERE s.user_id = users.id ORDER BY s.expires_at DESC, s.id LIMIT 1)`
}

// the columns of a `Payment`
const paymentColumns = {
  paidUntil,
  activeUntil,
  readableUntil: users.readableUntil,
  createdAt: users.createdAt,
  store: sql<StoreName | null>`${lastSubscription(sql`s.store`)}`,
  renews: sql<
    boolean | null
  >`${lastSubscription(sql`CASE WHEN s.expires_at > now() THEN s.renews END`)}`,
  depositsExpireOn: sql<
    string | null
  >`(SELECT max(${depositExpiresOn})::text FROM ${deposits} WHERE ${deposits.userId} = ${users.id})`,
}

export async function findPayment(
  userId: string,
  executor: Executor,
): Promise<Payment | undefined> {
  const [user] = await executor
    .select(paymentColumns)
    .from(users)
    .where(eq(users.id, userId))
  return user
}

/**
 * Get the payment of the account of the session `sessionId`. Undefined if the session has ended or expired
 */
export async function findSessionPayment(
  sessionId: string,
  executor: Executor,
): Promise<Payment | undefined> {
  const [user] = await executor
    .select(paymentColumns)
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())))
  return user
}

/**
 * Returns true if an account may upload: payments are off, or `activeUntil` is later than `now`
 *
 * @param activeUntil When the account stops syncing: the end of its web time plus `GRACE_PERIOD`, or the end of its store subscriptions, whichever is later
 */
export function accountActive(activeUntil: Date | null, now: Date): boolean {
  return !paymentsOn() || (activeUntil !== null && activeUntil > now)
}

/**
 * Returns true if an account may download: it may upload, or support lets it read until after `now`
 */
export function accountReadable(
  activeUntil: Date | null,
  readableUntil: Date | null,
  now: Date,
): boolean {
  return (
    accountActive(activeUntil, now) ||
    (readableUntil !== null && readableUntil > now)
  )
}

/**
 * Returns true if payments are off, or `paidUntil` is later than `now`. Unlike `accountActive`, the grace period doesn't count
 *
 * Only such an account may change who a wallet is shared with, or start a key rotation
 */
export function paidUp(paidUntil: Date | null, now: Date): boolean {
  return !paymentsOn() || (paidUntil !== null && paidUntil > now)
}
