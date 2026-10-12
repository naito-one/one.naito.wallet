import { and, eq, gt, lt, ne } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { sessions } from '../db/schema'
import { HASH, PRG } from '../lib/crypto'

/**
 * How long a session lives after its last use, in ms
 */
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000

/**
 * How often we push back the expiry of a session in use, in ms. This way we write to an active session at most once per interval
 */
const RENEWAL_INTERVAL = 24 * 60 * 60 * 1000

export interface IssuedSession {
  /**
   * Sent as `Authorization: Bearer <token>`. The server only stores its hash, so it can't return the token again
   */
  token: string
  userId: string
}

/**
 * Create a session for `userId`, and delete the expired sessions of `userId`
 */
export async function createSession(userId: string): Promise<IssuedSession> {
  // the token is high-entropy, so HASH is enough to make a database dump useless
  const token = PRG(32).toString('base64')

  // this is the only place expired sessions are deleted
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())))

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
 * Returns true if the session `id` exists and hasn't expired
 *
 * Unlike `findSession`, we don't push back the expiry, because a stream calls this on every batch and push. We lock the row until the transaction of `executor` ends, so deleting the session waits for a batch checked against it to be stored
 */
export async function sessionActive(
  id: string,
  executor: Executor = db,
): Promise<boolean> {
  const [found] = await executor
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
    .for('share')
  return found !== undefined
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
