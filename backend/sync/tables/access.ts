import { and, eq, inArray, not } from 'drizzle-orm'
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
 * Remove null, undefined and duplicate ids
 */
function wanted(ids: (string | null | undefined)[]): string[] {
  // a column a client left out of a new row is undefined
  return [...new Set(ids.filter((id) => id != null))]
}

/**
 * Get the ids among `ids` whose `wallet_id` column is `walletId`. A missing row and a null id are left out
 */
async function inWallet(
  walletId: string,
  table: PgTable,
  idColumn: PgColumn,
  walletIdColumn: PgColumn,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  const targets = wanted(ids)
  if (targets.length === 0) {
    return new Set()
  }
  const rows = await executor
    .select({ id: idColumn })
    .from(table)
    .where(and(inArray(idColumn, targets), eq(walletIdColumn, walletId)))
  return new Set(rows.map((row) => row.id as string))
}

/**
 * Get the ids among `ids` whose account is in `walletId`. A missing row and a null id are left out
 */
async function inWalletThroughAccount(
  walletId: string,
  table: PgTable,
  idColumn: PgColumn,
  accountIdColumn: PgColumn,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  const targets = wanted(ids)
  if (targets.length === 0) {
    return new Set()
  }
  const rows = await executor
    .select({ id: idColumn })
    .from(table)
    .innerJoin(accounts, eq(accounts.id, accountIdColumn))
    .where(and(inArray(idColumn, targets), eq(accounts.walletId, walletId)))
  return new Set(rows.map((row) => row.id as string))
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
 * Returns true if the caller's session holds the rotation lock of every wallet of `walletIds`
 */
export async function holdsRotations(
  caller: Caller,
  walletIds: string[],
  executor: Executor,
): Promise<boolean> {
  const ids = wanted(walletIds)
  const held = await executor
    .select({ walletId: walletRotations.walletId })
    .from(walletRotations)
    .where(
      and(
        inArray(walletRotations.walletId, ids),
        eq(walletRotations.sessionId, caller.sessionId),
      ),
    )
  return held.length === ids.length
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
 * Get the accounts among `ids` that exist in `walletId`. Null ids are skipped
 */
export function accessibleAccounts(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWallet(
    walletId,
    accounts,
    accounts.id,
    accounts.walletId,
    ids,
    executor,
  )
}

/**
 * Get the categories among `ids` that exist in `walletId`. Null ids are skipped
 */
export function accessibleCategories(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWallet(
    walletId,
    categories,
    categories.id,
    categories.walletId,
    ids,
    executor,
  )
}

/**
 * Get the labels among `ids` that exist in `walletId`. Null ids are skipped
 */
export function accessibleLabels(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWallet(walletId, labels, labels.id, labels.walletId, ids, executor)
}

/**
 * Get the debts among `ids` that exist in `walletId`. Null ids are skipped
 */
export function accessibleDebts(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWallet(walletId, debts, debts.id, debts.walletId, ids, executor)
}

/**
 * Get the planned payments among `ids` that exist and have their account in `walletId`. Null ids are skipped
 */
export function accessiblePlanned(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWalletThroughAccount(
    walletId,
    planned,
    planned.id,
    planned.accountId,
    ids,
    executor,
  )
}

/**
 * Get the records among `ids` that exist and have their account in `walletId`. Null ids are skipped
 */
export function accessibleRecords(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWalletThroughAccount(
    walletId,
    records,
    records.id,
    records.accountId,
    ids,
    executor,
  )
}

/**
 * Check one foreign key of an incoming row
 *
 * We keep the value the client sent when its target is in the domain. Otherwise we silently restore the previous value
 *
 * @param accessible The targets in the domain, from one of the `accessible` functions
 * @param id The value the client sent
 * @param oldId The previous value. Undefined when the row is new
 * @param message Error message when the row can't be fixed
 * @throws ProtectionError when a new row points outside the domain
 */
export function keepOrRestore<T extends string | null>(
  accessible: Set<string>,
  id: T,
  oldId: T | undefined,
  message: string,
): T {
  if (id !== null && accessible.has(id)) {
    return id
  }
  if (oldId === undefined) {
    throw new ProtectionError(message)
  }
  return oldId
}

/**
 * `keepOrRestore` for a column that may be null. We keep null
 */
export function keepOrRestoreOptional(
  accessible: Set<string>,
  id: string | null,
  oldId: string | null | undefined,
  message: string,
): string | null {
  return id === null ? null : keepOrRestore(accessible, id, oldId, message)
}
