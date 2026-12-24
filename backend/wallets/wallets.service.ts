import { and, eq, ne, sql } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import {
  apiKeyWallets,
  walletGrants,
  walletRotations,
  wallets,
} from '../db/schema'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { ownsWallet } from '../sync/tables/access'
import { walletsSync } from '../sync/tables/wallets'
import { Caller, Row } from '../sync/types'
import { checkCaller } from '../sessions/sessions.service'
import { accountActive, findPayment, paidUp } from '../users/payments'

/**
 * Get the wallets among `ids` that `caller` holds a grant on
 *
 * @throws SessionEndedError if the session of `caller` ended
 * @throws AccountSuspendedError if the account of `caller` may not download
 */
// checks the caller and reads through the `wallets` sync registration like the stream, so it never returns a wallet the stream wouldn't
export async function findWallets(
  caller: Caller,
  ids: string[],
): Promise<Row[]> {
  await checkCaller(caller)
  return createDrizzleSyncStore().selectByIdsInDomain(
    getSyncTable(walletsSync.name),
    caller.userId,
    ids,
  )
}

/**
 * Result of `lockWallet`
 *
 * - `{ leaseId }`: the caller's session holds the lock, taken from nobody, taken over, or already held
 * - `held_elsewhere`: another session holds the lock
 * - `not_owner`: only the owner can rotate a wallet
 * - `payment_required`: the account has no time paid, or its session already holds the lock but the grace period ended
 */
export type LockResult =
  { leaseId: string } | 'held_elsewhere' | 'not_owner' | 'payment_required'

/**
 * Copy the `lease_id` of the `wallet_rotations` row of `walletId` to `wallets.rotation_lease`, so every holder learns of the rotation, and of a takeover, on the `wallets` stream
 *
 * We read the lock instead of passing a value, so the column always matches the lock whatever the order of a lock and an unlock
 *
 * @throws Error if the column didn't change. That happens when `tx` isn't the transaction that set `nt1.server`
 */
async function publishRotationFlag(tx: Executor, walletId: string) {
  // one publish at a time per wallet. without it, an unlock reading the lock before a takeover commits would write the old lease over the new one
  await tx
    .select({ id: wallets.id })
    .from(wallets)
    .where(eq(wallets.id, walletId))
    .for('update')
  // a separate statement, so it reads the lock as committed by the publish we waited for
  const [lock] = await tx
    .select({ leaseId: walletRotations.leaseId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  const rotationLease = lock?.leaseId ?? null
  // lets the `replace_wallet_if_newer` trigger accept the change without a newer `op_time`, until the transaction ends
  await tx.execute(sql`SELECT set_config('nt1.server', 'on', true)`)
  // skip the write when the value is unchanged, so the row isn't pushed to every holder again
  await tx
    .update(wallets)
    .set({ rotationLease })
    .where(
      and(
        eq(wallets.id, walletId),
        sql`${wallets.rotationLease} IS DISTINCT FROM ${rotationLease}`,
      ),
    )
  const [stored] = await tx
    .select({ rotationLease: wallets.rotationLease })
    .from(wallets)
    .where(eq(wallets.id, walletId))
  if (stored && stored.rotationLease !== rotationLease) {
    throw new Error(`Failed to publish the rotation flag of wallet ${walletId}`)
  }
}

/**
 * Get the session holding the rotation lock of `walletId`, if any
 */
async function lockHolder(
  executor: Executor,
  walletId: string,
): Promise<string | undefined> {
  const [lock] = await executor
    .select({ sessionId: walletRotations.sessionId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  return lock?.sessionId
}

/**
 * Lock a wallet `caller` owns for a key rotation by their session (docs/security-whitepaper.md, Section 8.3)
 *
 * We wait for every write that already passed its access check to be stored, so no write with the old key lands after the lock. Each session taking the lock gets a new lease, and a session that already holds it keeps its own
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
    const payment = await findPayment(caller.userId, tx)
    const now = new Date()
    // a rotation that already holds the lock may resume through the grace period, so it releases the lock instead of blocking the other holders
    const allowed =
      payment &&
      ((await lockHolder(tx, walletId)) === caller.sessionId
        ? accountActive(payment.activeUntil, now)
        : paidUp(payment.paidUntil, now))
    if (!allowed) {
      return 'payment_required'
    }
    const insert = tx
      .insert(walletRotations)
      .values({ walletId, sessionId: caller.sessionId })
    await (takeOver
      ? insert.onConflictDoUpdate({
          target: walletRotations.walletId,
          set: { sessionId: caller.sessionId, leaseId: sql`uuidv4()` },
          // the session already holding the lock keeps its lease
          setWhere: ne(walletRotations.sessionId, caller.sessionId),
        })
      : insert.onConflictDoNothing({ target: walletRotations.walletId }))
    const [lock] = await tx
      .select({
        sessionId: walletRotations.sessionId,
        leaseId: walletRotations.leaseId,
      })
      .from(walletRotations)
      .where(eq(walletRotations.walletId, walletId))
    await publishRotationFlag(tx, walletId)
    if (lock?.sessionId !== caller.sessionId) {
      return 'held_elsewhere'
    }
    // the domain key is about to change, so every API key loses the wallet, and only a new key reaches it again (docs/security-whitepaper.md, Section 8.4)
    await tx
      .update(apiKeyWallets)
      .set({ encDomainKey: null })
      .where(eq(apiKeyWallets.walletId, walletId))
    return { leaseId: lock.leaseId }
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
  const holder = await lockHolder(db, walletId)
  if (!holder) {
    return 'free'
  }
  return holder === caller.sessionId ? 'held' : 'held_elsewhere'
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
  // one transaction, so `wallet_rotations` and `wallets.rotation_lease` never disagree
  return db.transaction(async (tx) => {
    await tx
      .delete(walletRotations)
      .where(
        and(
          eq(walletRotations.walletId, walletId),
          eq(walletRotations.sessionId, caller.sessionId),
        ),
      )
    const holder = await lockHolder(tx, walletId)
    await publishRotationFlag(tx, walletId)
    return !holder
  })
}
