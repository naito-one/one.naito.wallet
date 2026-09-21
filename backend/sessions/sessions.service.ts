import { and, eq, gt, lt, ne } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { sessions } from '../db/schema'
import { HASH, PRG } from '../lib/crypto'

/**
 * In ms, measured from the last use
 */
const SESSION_TTL = 30 * 24 * 60 * 60 * 1000

/**
 * In ms, so an active session is written to at most once per interval
 */
const RENEWAL_INTERVAL = 24 * 60 * 60 * 1000

export interface IssuedSession {
  token: string // Sent as `Authorization: Bearer <token>`. The server cannot give it out again
  userId: string
}

export async function createSession(userId: string): Promise<IssuedSession> {
  // high-entropy, so HASH rather than sHASH is enough for a database dump to yield no usable session
  const token = PRG(32).toString('base64')

  // expired sessions are only ever cleared here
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
 * The unexpired session `token` belongs to, whose expiry is pushed back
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
 * Whether the session `id` still exists and hasn't expired. Unlike `findSession`, it doesn't push the expiry back, since a stream checks it on every batch and push
 *
 * The row is locked until `executor`'s transaction ends, so ending the session waits for a batch checked against it to be stored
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
 * End every session of `userId` except `keepId`, such as once the account's keys were replaced and the others hold the old ones
 *
 * @param executor The transaction replacing the keys, so neither happens without the other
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
