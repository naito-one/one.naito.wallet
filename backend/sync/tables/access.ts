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
 * Whether the row `id` names `walletId` in its own `wallet_id` column. False if the row doesn't exist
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
 * Whether the row `id` reaches `walletId` through the account its `accountIdColumn` points at. False if the row doesn't exist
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
 * The grant `userId` holds on `walletId` that hasn't been dropped, with the session holding the wallet's rotation lock if there is one
 *
 * The grant is locked until `executor`'s transaction ends, so it can't be dropped, and the rotation lock can't be set, before a write checked against it is stored. `lockWallet` locks every grant of the wallet for that reason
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
  // a separate statement, since one that waited on the grant's lock still reads from the snapshot it started with and would miss a rotation lock set meanwhile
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
 * Whether `caller` holds a grant to wallet `walletId` that hasn't been dropped, shared by every table who has a walletId column
 *
 * This decides only whether the sync engine routes ciphertext to a user. It is not the security boundary, which is whether they hold a key that decrypts it. See docs/security-whitepaper.md
 *
 * @throws WalletLockedError while another session rotates the wallet, since its re-encrypted rows would reach a session that can't open them yet
 * @throws WalletNotFoundError if the wallet doesn't exist at all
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
 * Whether `caller` holds a grant to wallet `walletId` that hasn't been dropped and lets them write (docs/security-whitepaper.md, Section 8.2)
 *
 * Unlike `canAccessWallet`, this is the one access decision the server makes rather than a routing one: a read-only holder has the domain key and could seal a valid row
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
 * Whether `userId` owns `walletId`: their own grant on it is one they issued themselves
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
 * Whether `domainId` is the caller themselves, for a table scoped to a user rather than a wallet
 */
export async function isOwnDomain(
  caller: Caller,
  domainId: string,
): Promise<boolean> {
  return caller.userId === domainId
}

/**
 * Whether a `wallets` row with id `walletId` is stored, whoever holds it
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
 * Whether `walletId` has no access grant at all, which is the case for a wallet the client has just created and is about to claim by granting itself access
 *
 * A dropped grant still counts, so a wallet everyone has left can't be claimed by someone new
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
 * Will return false if the account doesn't exist or if it isn't linked to the given walletId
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
 * Will return false if the category doesn't exist or if it isn't linked to the given walletId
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
 * Will return false if the label doesn't exist or if it isn't linked to the given walletId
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
 * Will return false if the debt doesn't exist or if it isn't linked to the given walletId
 */
export function canAccessDebt(
  walletId: string,
  debtId: string,
  executor: Executor,
): Promise<boolean> {
  return inWallet(walletId, debts, debts.id, debts.walletId, debtId, executor)
}

/**
 * Will return false if the planned payment doesn't exist or if its account isn't linked to the given walletId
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
 * Will return false if the record doesn't exist or if its account isn't linked to the given walletId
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
 * Resolve one foreign key of an incoming row: keep the value the client sent when its target is inside the domain, and silently restore the previous one when it isn't
 *
 * @param canAccess Whether the target of `id` is inside the domain
 * @param id The value the client sent
 * @param oldId The value the row had before, absent when the row is new
 * @param message What to report when the row cannot be fixed
 * @throws ProtectionError when there is no previous value to fall back on, meaning a new row pointing outside the domain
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
