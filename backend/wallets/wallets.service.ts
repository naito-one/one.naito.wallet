import { and, eq, ne, sql } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { walletGrants, walletRotations, wallets } from '../db/schema'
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
 * Set `walletId`'s `rotating` column to whether a rotation flag exists for it, so every session holding a grant on it learns of the rotation on the `wallets` stream
 *
 * Derived from `wallet_rotations` rather than tracked, so no order of a lock and an unlock can leave the column saying the opposite of the flag
 *
 * `nt1.server` lets the `replace_wallet_if_newer` trigger take the new value without a newer `op_time`. Moving `op_time` instead would stop every stored wallet row from opening, since the seal binds it. The setting lasts for the transaction, which both callers end right after, and a rollback discards it
 *
 * @throws If the column didn't take the value, which is what an `Executor` that isn't the transaction holding the setting would silently do
 */
async function publishRotationFlag(tx: Executor, walletId: string) {
  const [lock] = await tx
    .select({ walletId: walletRotations.walletId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  const rotating = lock !== undefined
  await tx.execute(sql`SELECT set_config('nt1.server', 'on', true)`)
  // nothing is written when the column already says it, so a lock a second session loses, and an unlock by a session holding none, don't push the wallet row to every holder again
  await tx
    .update(wallets)
    .set({ rotating })
    .where(and(eq(wallets.id, walletId), ne(wallets.rotating, rotating)))
  const [stored] = await tx
    .select({ rotating: wallets.rotating })
    .from(wallets)
    .where(eq(wallets.id, walletId))
  if (stored && stored.rotating !== rotating) {
    throw new Error(`Failed to publish the rotation flag of wallet ${walletId}`)
  }
}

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
    await publishRotationFlag(tx, walletId)
    return lock?.sessionId === caller.sessionId ? 'held' : 'held_elsewhere'
  })
}

/**
 * Clear the rotation flag of `walletId` if the caller's session holds it
 *
 * @returns False if another session holds it
 */
export function unlockWallet(
  caller: Caller,
  walletId: string,
): Promise<boolean> {
  // one transaction, so the flag row and the column it is published as are never seen disagreeing
  return db.transaction(async (tx) => {
    await tx
      .delete(walletRotations)
      .where(
        and(
          eq(walletRotations.walletId, walletId),
          eq(walletRotations.sessionId, caller.sessionId),
        ),
      )
    const [lock] = await tx
      .select({ sessionId: walletRotations.sessionId })
      .from(walletRotations)
      .where(eq(walletRotations.walletId, walletId))
    await publishRotationFlag(tx, walletId)
    return !lock
  })
}
