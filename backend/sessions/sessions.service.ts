import { Duration } from 'luxon'
import { and, eq, gt, ne } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { sessions, users } from '../db/schema'
import { HASH, PRG } from '../lib/crypto'
import { accountActive } from '../lib/shared'
import { AccountInactiveError, SessionEndedError } from '../sync/types'

/**
 * How long a session lives after its last use, in ms
 */
const SESSION_TTL = Duration.fromObject({ days: 30 }).toMillis()

/**
 * How often we push back the expiry of a session in use, in ms. This way we write to an active session at most once per interval
 */
const RENEWAL_INTERVAL = Duration.fromObject({ days: 1 }).toMillis()

export interface IssuedSession {
  /**
   * Sent as `Authorization: Bearer <token>`. The server only stores its hash, so it can't return the token again
   */
  token: string
  userId: string
}

/**
 * Create a session for `userId`
 */
export async function createSession(userId: string): Promise<IssuedSession> {
  // the token is high-entropy, so HASH is enough to make a database dump useless
  const token = PRG(32).toString('base64')

  await db.insert(sessions).values({
    userId,
    tokenHash: HASH(token),
    expiresAt: new Date(Date.now() + SESSION_TTL),
  })

  return { token, userId }
}

/**
 * Find the unexpired session of `token`, and push back its expiry
 */
export async function findSession(token: string) {
  const [found] = await db
    .select({
      id: sessions.id,
      userId: sessions.userId,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(
      and(
        eq(sessions.tokenHash, HASH(token)),
        gt(sessions.expiresAt, new Date()),
      ),
    )

  if (!found) {
    return undefined
  }

  const now = Date.now()
  if (found.expiresAt.getTime() < now + SESSION_TTL - RENEWAL_INTERVAL) {
    await db
      .update(sessions)
      .set({ expiresAt: new Date(now + SESSION_TTL) })
      .where(eq(sessions.id, found.id))
  }

  return { id: found.id, userId: found.userId }
}

/**
 * Find the payment state of the account of the session `id`, if the session exists and hasn't expired
 *
 * We lock the session row until the transaction of `executor` ends, so deleting the session waits for a batch checked against it to be stored
 *
 * @throws SessionEndedError when the session doesn't exist or expired
 */
async function lockCaller(id: string, executor: Executor) {
  const [found] = await executor
    .select({ paidUntil: users.paidUntil, lifetime: users.lifetime })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
    .for('share', { of: sessions })
  if (!found) {
    throw new SessionEndedError('This session has ended')
  }
  return found
}

/**
 * Check that the session `id` exists and hasn't expired. Enough to read, whatever the account paid
 *
 * Unlike `findSession`, we don't push back the expiry, because a stream calls this on every batch and push
 *
 * @throws SessionEndedError when the session doesn't exist or expired
 */
export async function checkCaller(
  id: string,
  executor: Executor = db,
): Promise<void> {
  await lockCaller(id, executor)
}

/**
 * Check that the session `id` exists and hasn't expired, and that its account may upload
 *
 * @throws SessionEndedError when the session doesn't exist or expired
 * @throws AccountInactiveError when the account hasn't paid, and its grace period ended
 */
export async function checkWriter(
  id: string,
  executor: Executor = db,
): Promise<void> {
  const { paidUntil, lifetime } = await lockCaller(id, executor)
  if (!accountActive(paidUntil, lifetime, new Date())) {
    throw new AccountInactiveError('This account has no active subscription')
  }
}

export async function deleteSession(id: string) {
  await db.delete(sessions).where(eq(sessions.id, id))
}

/**
 * Delete every session of `userId` except `keepId`
 *
 * Used when the account's keys change, because the other sessions hold the old keys
 *
 * @param executor The transaction that replaces the keys, so both happen together
 */
export async function deleteOtherSessions(
  userId: string,
  keepId: string,
  executor: Executor = db,
) {
  await executor
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.id, keepId)))
}
