import { and, eq, not } from 'drizzle-orm'
import { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { Executor } from '../../db/database'
import {
  accounts,
  categories,
  debts,
  labels,
  planned,
  records,
  wallets,
  walletGrants,
  walletRotations,
} from '../../db/schema'
import {
  Caller,
  ProtectionError,
  WalletLockedError,
  WalletNotFoundError,
} from '../types'

/**
 * Returns true if the `wallet_id` column of row `id` is `walletId`. False when the row doesn't exist
 */
async function inWallet(
  walletId: string,
  table: PgTable,
  idColumn: PgColumn,
  walletIdColumn: PgColumn,
  id: string,
  executor: Executor,
): Promise<boolean> {
  const rows = await executor
    .select({ walletId: walletIdColumn })
    .from(table)
    .where(eq(idColumn, id))
    .limit(1)
  return (rows[0]?.walletId as string | undefined) === walletId
}

/**
 * Returns true if the account of row `id` is in `walletId`. False when the row doesn't exist
 */
async function inWalletThroughAccount(
  walletId: string,
  table: PgTable,
  idColumn: PgColumn,
  accountIdColumn: PgColumn,
  id: string,
  executor: Executor,
): Promise<boolean> {
  const rows = await executor
    .select({ walletId: accounts.walletId })
    .from(table)
    .innerJoin(accounts, eq(accounts.id, accountIdColumn))
    .where(eq(idColumn, id))
    .limit(1)
  return rows[0]?.walletId === walletId
}

/**
 * Get the grant `userId` holds on `walletId`, unless it was dropped. Also returns the session holding the rotation lock of the wallet, if any
 *
 * We lock the grant until the transaction of `executor` ends. So the grant can't be dropped, and the rotation lock can't be set, before a write checked against it is stored. That is why `lockWallet` locks every grant of the wallet
 */
async function heldGrant(
  userId: string,
  walletId: string,
  executor: Executor,
): Promise<
  | { accessLevel: string; grantedBy: string; lockedBy: string | null }
  | undefined
> {
  const [grant] = await executor
    .select({
      accessLevel: walletGrants.accessLevel,
      grantedBy: walletGrants.grantedBy,
    })
    .from(walletGrants)
    .where(
      and(
        eq(walletGrants.userId, userId),
        eq(walletGrants.walletId, walletId),
        not(walletGrants.deleted),
      ),
    )
    .limit(1)
    .for('share')
  if (!grant) {
    return undefined
  }
  // a separate statement, because a statement that waited for the grant's lock still reads its starting snapshot
  // it would miss a rotation lock set in the meantime
  const [rotation] = await executor
    .select({ sessionId: walletRotations.sessionId })
    .from(walletRotations)
    .where(eq(walletRotations.walletId, walletId))
  return { ...grant, lockedBy: rotation?.sessionId ?? null }
}

/**
 * @throws WalletLockedError if a session other than the caller's is rotating the wallet
 */
function checkUnlocked(caller: Caller, lockedBy: string | null) {
  if (lockedBy !== null && lockedBy !== caller.sessionId) {
    throw new WalletLockedError('Another session is rotating this wallet')
  }
}

/**
 * Returns true if `caller` holds a grant on `walletId` that wasn't dropped. Used by every table scoped to a wallet
 *
 * This only decides where the sync engine sends ciphertext. The security boundary is holding a key that decrypts it
 *
 * @throws WalletLockedError while another session rotates the wallet, because its re-encrypted rows would reach a session that can't decrypt them yet
 * @throws WalletNotFoundError if the wallet doesn't exist
 */
export async function canAccessWallet(
  caller: Caller,
  walletId: string,
  executor: Executor,
): Promise<boolean> {
  const grant = await heldGrant(caller.userId, walletId, executor)
  if (!grant) {
    if (!(await walletExists(walletId, executor))) {
      throw new WalletNotFoundError('This wallet no longer exists')
    }
    return false
  }
  checkUnlocked(caller, grant.lockedBy)
  return true
}

/**
 * Returns true if `caller` holds a write grant on `walletId` that wasn't dropped (docs/security-whitepaper.md, Section 8.2)
 *
 * Unlike `canAccessWallet`, this is a real access decision. A reader holds the domain key, so only the server can stop them from sealing a valid row
 *
 * @throws WalletLockedError while another session rotates the wallet
 */
export async function canWriteWallet(
  caller: Caller,
  walletId: string,
  executor: Executor,
): Promise<boolean> {
  const grant = await heldGrant(caller.userId, walletId, executor)
  if (!grant) {
    return false
  }
  checkUnlocked(caller, grant.lockedBy)
  return grant.accessLevel === 'write'
}

/**
 * @throws WalletLockedError while a session other than the caller's rotates `walletId`
 */
export async function assertUnlocked(
  caller: Caller,
  walletId: string,
  executor: Executor,
) {
  const grant = await heldGrant(caller.userId, walletId, executor)
  checkUnlocked(caller, grant?.lockedBy ?? null)
}

/**
 * Returns true if `userId` owns `walletId`, meaning they issued their own grant on it
 */
export async function ownsWallet(
  userId: string,
  walletId: string,
  executor: Executor,
): Promise<boolean> {
  const grant = await heldGrant(userId, walletId, executor)
  return grant?.grantedBy === userId
}

/**
 * Returns true if `domainId` is the caller's user id. Used by tables scoped to a user
 */
export async function isOwnDomain(
  caller: Caller,
  domainId: string,
): Promise<boolean> {
  return caller.userId === domainId
}

/**
 * Returns true if the wallet `walletId` is stored, whoever holds it
 */
export async function walletExists(
  walletId: string,
  executor: Executor,
): Promise<boolean> {
  const [found] = await executor
    .select({ id: wallets.id })
    .from(wallets)
    .where(eq(wallets.id, walletId))
    .limit(1)
  return found !== undefined
}

/**
 * Returns true if `walletId` has no grant at all, like a wallet the client just created and is about to claim
 *
 * A dropped grant still counts, so nobody new can claim a wallet everyone has left
 */
export async function canClaimWallet(
  walletId: string,
  executor: Executor,
): Promise<boolean> {
  return (
    (
      await executor
        .select({ walletId: walletGrants.walletId })
        .from(walletGrants)
        .where(eq(walletGrants.walletId, walletId))
        .limit(1)
    ).length === 0
  )
}

/**
 * Returns true if the account `accountId` exists in `walletId`
 */
export function canAccessAccount(
  walletId: string,
  accountId: string,
  executor: Executor,
): Promise<boolean> {
  return inWallet(
    walletId,
    accounts,
    accounts.id,
    accounts.walletId,
    accountId,
    executor,
  )
}

/**
 * Returns true if the category `categoryId` exists in `walletId`
 */
export function canAccessCategory(
  walletId: string,
  categoryId: string,
  executor: Executor,
): Promise<boolean> {
  return inWallet(
    walletId,
    categories,
    categories.id,
    categories.walletId,
    categoryId,
    executor,
  )
}

/**
 * Returns true if the label `labelId` exists in `walletId`
 */
export function canAccessLabel(
  walletId: string,
  labelId: string,
  executor: Executor,
): Promise<boolean> {
  return inWallet(
    walletId,
    labels,
    labels.id,
    labels.walletId,
    labelId,
    executor,
  )
}

/**
 * Returns true if the debt `debtId` exists in `walletId`
 */
export function canAccessDebt(
  walletId: string,
  debtId: string,
  executor: Executor,
): Promise<boolean> {
  return inWallet(walletId, debts, debts.id, debts.walletId, debtId, executor)
}

/**
 * Returns true if the planned payment `plannedId` exists and its account is in `walletId`
 */
export function canAccessPlanned(
  walletId: string,
  plannedId: string,
  executor: Executor,
): Promise<boolean> {
  return inWalletThroughAccount(
    walletId,
    planned,
    planned.id,
    planned.accountId,
    plannedId,
    executor,
  )
}

/**
 * Returns true if the record `recordId` exists and its account is in `walletId`
 */
export function canAccessRecord(
  walletId: string,
  recordId: string,
  executor: Executor,
): Promise<boolean> {
  return inWalletThroughAccount(
    walletId,
    records,
    records.id,
    records.accountId,
    recordId,
    executor,
  )
}

/**
 * Check one foreign key of an incoming row
 *
 * We keep the value the client sent when its target is in the domain. Otherwise we silently restore the previous value
 *
 * @param canAccess True if the target of `id` is in the domain
 * @param id The value the client sent
 * @param oldId The previous value. Undefined when the row is new
 * @param message Error message when the row can't be fixed
 * @throws ProtectionError when a new row points outside the domain
 */
export function keepOrRestore<T extends string | null>(
  canAccess: boolean,
  id: T,
  oldId: T | undefined,
  message: string,
): T {
  if (canAccess) {
    return id
  }
  if (oldId === undefined) {
    throw new ProtectionError(message)
  }
  return oldId
}
