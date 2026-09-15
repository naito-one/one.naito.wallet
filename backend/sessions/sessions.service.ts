import { and, eq, gt, lt, ne } from 'drizzle-orm'
import { db } from '../db/database'
import { session } from '../db/schema'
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
    .delete(session)
    .where(and(eq(session.userId, userId), lt(session.expiresAt, new Date())))

  await db.insert(session).values({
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
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    })
    .from(session)
    .where(
      and(
        eq(session.tokenHash, HASH(token)),
        gt(session.expiresAt, new Date()),
      ),
    )

  if (!found) {
    return undefined
  }

  const now = Date.now()
  if (found.expiresAt.getTime() < now + SESSION_TTL - RENEWAL_INTERVAL) {
    await db
      .update(session)
      .set({ expiresAt: new Date(now + SESSION_TTL) })
      .where(eq(session.id, found.id))
  }

  return { id: found.id, userId: found.userId }
}

export async function deleteSession(id: string) {
  await db.delete(session).where(eq(session.id, id))
}

/**
 * End every session of `userId` except `keepId`, such as once the account's keys were replaced and the others hold the old ones
 */
export async function deleteOtherSessions(userId: string, keepId: string) {
  await db
    .delete(session)
    .where(and(eq(session.userId, userId), ne(session.id, keepId)))
}
