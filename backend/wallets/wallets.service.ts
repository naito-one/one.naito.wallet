import { and, eq, ne, sql } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import { walletGrants, walletRotations, wallets } from '../db/schema'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { ownsWallet } from '../sync/tables/access'
import { walletsSync } from '../sync/tables/wallets'
import { Caller, Row } from '../sync/types'

// goes through the `wallets` sync registration, so it never returns a wallet the stream wouldn't
const store = createDrizzleSyncStore(getSyncTable(walletsSync.name))

export function findWallets(userId: string, ids: string[]): Promise<Row[]> {
  return store.selectByIdsInDomain(userId, ids)
}

/**
 * Result of `lockWallet`
 *
 * - `acquired`: the caller's session took the lock, from nobody or by taking it over
 * - `held`: the caller's session already held the lock
 * - `held_elsewhere`: another session holds the lock
 * - `not_owner`: only the owner can rotate a wallet
 */
export type LockResult = 'acquired' | 'held' | 'held_elsewhere' | 'not_owner'

/**
 * Copy the `wallet_rotations` row of `walletId` to `wallets.rotating`, so every holder learns of the rotation on the `wallets` stream
 *
 * We read the lock instead of passing a value, so the column always matches the lock whatever the order of a lock and an unlock
 *
 * @throws Error if the column didn't change. That happens when `tx` isn't the transaction that set `nt1.server`
 */
async function publishRotationFlag(tx: Executor, walletId: string) {
  const [lock] = await tx
    .select({ walletId: walletRotations.walletId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  const rotating = lock !== undefined
  // lets the `replace_wallet_if_newer` trigger accept the change without a newer `op_time`, until the transaction ends
  await tx.execute(sql`SELECT set_config('nt1.server', 'on', true)`)
  // skip the write when the value is unchanged, so the row isn't pushed to every holder again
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
 * Lock a wallet `caller` owns for a key rotation by their session (docs/security-whitepaper.md, Section 8.3)
 *
 * We wait for every write that already passed its access check to be stored, so no write with the old key lands after the lock
 *
 * @param takeOver Move the lock to the caller's session when another session holds it, such as an expired one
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
    const [before] = await tx
      .select({ sessionId: walletRotations.sessionId })
      .from(walletRotations)
      .where(eq(walletRotations.walletId, walletId))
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
    if (lock?.sessionId !== caller.sessionId) {
      return 'held_elsewhere'
    }
    return before?.sessionId === caller.sessionId ? 'held' : 'acquired'
  })
}

/**
 * Result of `rotationLock`
 *
 * - `held`: the caller's session holds the lock
 * - `held_elsewhere`: another session holds the lock
 * - `free`: nobody holds the lock
 * - `not_owner`: only the owner can rotate a wallet
 */
export type LockState = 'held' | 'held_elsewhere' | 'free' | 'not_owner'

/**
 * Read who holds the rotation lock of a wallet `caller` owns, without taking it
 *
 * A resumed rotation checks the lock this way instead of taking it again. Another session may have taken the rotation over and released the lock, and the resumed rotation's key is then dead
 */
export async function rotationLock(
  caller: Caller,
  walletId: string,
): Promise<LockState> {
  if (!(await ownsWallet(caller.userId, walletId, db))) {
    return 'not_owner'
  }
  const [lock] = await db
    .select({ sessionId: walletRotations.sessionId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  if (!lock) {
    return 'free'
  }
  return lock.sessionId === caller.sessionId ? 'held' : 'held_elsewhere'
}

/**
 * Unlock the rotation lock of `walletId` if the caller's session holds it
 *
 * @returns False if another session holds it
 */
export function unlockWallet(
  caller: Caller,
  walletId: string,
): Promise<boolean> {
  // one transaction, so `wallet_rotations` and `wallets.rotating` never disagree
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
