import { and, eq, gt, isNull, lte, or } from 'drizzle-orm'
import { Duration } from 'luxon'
import { db, type Executor } from '../db/database'
import { signupInvites, users } from '../db/schema'
import { HASH, PRG } from '../lib/crypto'

const INVITE_LIFETIME = Duration.fromObject({ days: 14 }).toMillis()

export interface Invite {
  /**
   * Goes in the link. We only store its hash, so it can't be returned again
   */
  token: string
  expiresAt: Date
}

/**
 * Create an invite that signs up one account, with `username` if it isn't null. Returns 'usernameTaken' if an account or another invite has `username`
 */
export async function createInvite(
  username: string | null,
  now = new Date(),
): Promise<Invite | 'usernameTaken'> {
  return db.transaction(async (tx) => {
    // an expired invite would keep its username from a new one
    await tx.delete(signupInvites).where(lte(signupInvites.expiresAt, now))

    if (username !== null) {
      const [account] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, username))
      if (account) {
        return 'usernameTaken'
      }
    }

    // high-entropy, so HASH is enough to make a database dump useless
    const token = PRG(32).toString('base64url')
    const expiresAt = new Date(now.getTime() + INVITE_LIFETIME)
    const [created] = await tx
      .insert(signupInvites)
      .values({ tokenHash: HASH(token), username, expiresAt })
      .onConflictDoNothing({ target: signupInvites.username })
      .returning({ id: signupInvites.id })
    return created ? { token, expiresAt } : 'usernameTaken'
  })
}

/**
 * Delete the live invite of `token` if it lets `username` sign up. Returns false if there is none
 *
 * A second signup with the same token waits for the row until the first one's transaction ends, then finds nothing to delete
 */
export async function claimInvite(
  tx: Executor,
  token: string,
  username: string,
  now: Date,
): Promise<boolean> {
  const claimed = await tx
    .delete(signupInvites)
    .where(
      and(
        eq(signupInvites.tokenHash, HASH(token)),
        gt(signupInvites.expiresAt, now),
        or(
          isNull(signupInvites.username),
          eq(signupInvites.username, username),
        ),
      ),
    )
    .returning({ id: signupInvites.id })
  return claimed.length > 0
}

/**
 * Returns true if a live invite keeps `username` for whoever holds it
 */
export async function inviteReserves(
  tx: Executor,
  username: string,
  now: Date,
): Promise<boolean> {
  const [reserved] = await tx
    .select({ id: signupInvites.id })
    .from(signupInvites)
    .where(
      and(
        eq(signupInvites.username, username),
        gt(signupInvites.expiresAt, now),
      ),
    )
  return reserved !== undefined
}
