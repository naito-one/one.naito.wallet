import { Duration } from 'luxon'
import { and, eq, gt, ne } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { apiKeys, sessions, users } from '../db/schema'
import { HASH, PRG } from '../lib/crypto'
import { openBetaEnd } from '../users/openBeta'
import { accountActive, accountReadable, activeUntil } from '../users/payments'
import {
  AccountInactiveError,
  AccountSuspendedError,
  SessionEndedError,
  type Caller,
} from '../sync/types'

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
  /**
   * When the open beta ends, so the app can tell the user they are part of it. Null outside the open beta
   */
  openBetaEnd: Date | null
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

  return { token, userId, openBetaEnd: openBetaEnd() }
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
 * The session or the API key a request came with
 */
export type CallerId = Pick<Caller, 'sessionId' | 'apiKeyId'>

/**
 * Find the payment state of the account of `caller`'s session, if it exists and hasn't expired, or of its API key, if it exists. A key never expires
 *
 * A key's id is drawn by the client, so we look it up only among the keys. So a key whose id matches someone's session id never gets the account of that session
 *
 * We lock the session or key row until the transaction of `executor` ends, so deleting it waits for a batch checked against it to be stored
 *
 * @throws SessionEndedError when the session or key doesn't exist, or the session expired
 */
async function lockCaller(caller: CallerId, executor: Executor) {
  const [found] = caller.apiKeyId
    ? await executor
        .select({ activeUntil, readableUntil: users.readableUntil })
        .from(apiKeys)
        .innerJoin(users, eq(users.id, apiKeys.userId))
        .where(eq(apiKeys.id, caller.apiKeyId))
        .for('share', { of: apiKeys })
    : await executor
        .select({ activeUntil, readableUntil: users.readableUntil })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(
          and(
            eq(sessions.id, caller.sessionId),
            gt(sessions.expiresAt, new Date()),
          ),
        )
        .for('share', { of: sessions })
  if (!found) {
    throw new SessionEndedError('This session has ended')
  }
  return found
}

/**
 * Check that the session or key of `caller` exists and hasn't expired, and that its account may download
 *
 * Unlike `findSession`, we don't push back the expiry, because a stream calls this on every batch and push
 *
 * @throws SessionEndedError when the session or key doesn't exist, or the session expired
 * @throws AccountSuspendedError when the account's grace period ended, and support doesn't let it read
 */
export async function checkCaller(
  caller: CallerId,
  executor: Executor = db,
): Promise<void> {
  const { activeUntil, readableUntil } = await lockCaller(caller, executor)
  if (!accountReadable(activeUntil, readableUntil, new Date())) {
    throw new AccountSuspendedError('This account is suspended')
  }
}

/**
 * Check that the session or key of `caller` exists and hasn't expired, and that its account may upload
 *
 * @throws SessionEndedError when the session or key doesn't exist, or the session expired
 * @throws AccountSuspendedError when the account may not download either, so the client stops reconnecting
 * @throws AccountInactiveError when the account hasn't paid, and its grace period ended, but support lets it read
 */
export async function checkWriter(
  caller: CallerId,
  executor: Executor = db,
): Promise<void> {
  const { activeUntil, readableUntil } = await lockCaller(caller, executor)
  const now = new Date()
  if (!accountReadable(activeUntil, readableUntil, now)) {
    throw new AccountSuspendedError('This account is suspended')
  }
  if (!accountActive(activeUntil, now)) {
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
