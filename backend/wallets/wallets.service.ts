import { and, eq } from 'drizzle-orm'
import { db } from '../db/database'
import { walletGrants, walletRotations } from '../db/schema'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { ownsWallet } from '../sync/tables/access'
import { walletsSync } from '../sync/tables/wallets'
import { Caller, Row } from '../sync/types'

// scoped by the wallet sync registration, so this never returns a wallet the stream wouldn't
const store = createDrizzleSyncStore(getSyncTable(walletsSync.name))

export function findWallets(userId: string, ids: string[]): Promise<Row[]> {
  return store.selectByIdsInDomain(userId, ids)
}

/**
 * The rotation lock after setting it: held by the caller's session, including when it already was, held by another session, or refused because only the owner rotates a wallet
 */
export type LockResult = 'held' | 'held_elsewhere' | 'not_owner'

/**
 * Set the rotation flag of a wallet `caller` owns, naming their session (docs/security-whitepaper.md, Section 8.3)
 *
 * Waits for every write to the wallet already past its access check to be stored, so none lands under the old key once the flag is set
 *
 * @param takeOver Move the flag to the caller's session when another session of theirs holds it, such as one that expired before the rotation completed
 */
export function lockWallet(
  caller: Caller,
  walletId: string,
  takeOver = false,
): Promise<LockResult> {
  return db.transaction(async (tx) => {
    // a write holds its grant locked until it is stored, see `heldGrant`
    await tx
      .select({ id: walletGrants.id })
      .from(walletGrants)
      .where(eq(walletGrants.walletId, walletId))
      .orderBy(walletGrants.id)
      .for('update')
    if (!(await ownsWallet(caller.userId, walletId, tx))) {
      return 'not_owner'
    }
    const insert = tx
      .insert(walletRotations)
      .values({ walletId, sessionId: caller.sessionId })
    await (takeOver
      ? insert.onConflictDoUpdate({
          target: walletRotations.walletId,
          set: { sessionId: caller.sessionId },
        })
      : insert.onConflictDoNothing({ target: walletRotations.walletId }))
    const [lock] = await tx
      .select({ sessionId: walletRotations.sessionId })
      .from(walletRotations)
      .where(eq(walletRotations.walletId, walletId))
    return lock?.sessionId === caller.sessionId ? 'held' : 'held_elsewhere'
  })
}

/**
 * Clear the rotation flag of `walletId` if the caller's session holds it
 *
 * @returns False if another session holds it
 */
export async function unlockWallet(
  caller: Caller,
  walletId: string,
): Promise<boolean> {
  await db
    .delete(walletRotations)
    .where(
      and(
        eq(walletRotations.walletId, walletId),
        eq(walletRotations.sessionId, caller.sessionId),
      ),
    )
  const [lock] = await db
    .select({ sessionId: walletRotations.sessionId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  return !lock
}
