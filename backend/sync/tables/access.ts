import { and, eq, inArray, isNotNull, not } from 'drizzle-orm'
import { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { Executor } from '../../db/database'
import {
  accounts,
  apiKeyWallets,
  budgets,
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
  SyncDomainTypeInput,
  SyncRefusalError,
} from '../types'

/**
 * Thrown when another session holds the rotation lock of the wallet (docs/security-whitepaper.md, Section 8.3)
 *
 * The client keeps the refused rows and tries again once it holds the new domain key
 */
export class WalletLockedError extends SyncRefusalError {
  /**
   * @param leaseId Lease of the lock we saw, null if nobody holds it, such as for a rotation the session lost to another one that already ended
   */
  constructor(
    message: string,
    readonly leaseId: string | null,
  ) {
    super({
      code: 'unavailable',
      message,
      ...(leaseId ? { detail: leaseId } : {}),
    })
  }
}

/**
 * Thrown when the wallet of a stream doesn't exist, such as a wallet hard deleted while a device was offline
 *
 * The client treats it like revoked access
 */
export class WalletNotFoundError extends SyncRefusalError {
  constructor(message: string) {
    super({ code: 'not_found', message })
  }
}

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
 * Get the grant `userId` holds on `walletId`, unless it was dropped. Also returns the rotation lock of the wallet, if any
 *
 * We lock the grant until the transaction of `executor` ends. So the grant can't be dropped, and the rotation lock can't be set, before a write checked against it is stored. That is why `lockWallet` locks every grant of the wallet
 */
async function heldGrant(
  userId: string,
  walletId: string,
  executor: Executor,
): Promise<
  | {
      accessLevel: string
      grantedBy: string
      lock: { sessionId: string; leaseId: string } | undefined
    }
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
  const [lock] = await rotationLocks([walletId], executor)
  return { ...grant, lock }
}

/**
 * Get the rotation locks of the wallets among `walletIds` that have one
 */
export function rotationLocks(
  walletIds: string[],
  executor: Executor,
): Promise<{ walletId: string; sessionId: string; leaseId: string }[]> {
  return executor
    .select({
      walletId: walletRotations.walletId,
      sessionId: walletRotations.sessionId,
      leaseId: walletRotations.leaseId,
    })
    .from(walletRotations)
    .where(inArray(walletRotations.walletId, wanted(walletIds)))
}

/**
 * @throws WalletLockedError if a session other than the caller's is rotating the wallet
 */
function checkUnlocked(
  caller: Caller,
  lock: { sessionId: string; leaseId: string } | undefined,
) {
  if (lock && lock.sessionId !== caller.sessionId) {
    throw new WalletLockedError(
      'Another session is rotating this wallet',
      lock.leaseId,
    )
  }
}

/**
 * Get the access level of the API key `apiKeyId` on `walletId`, unless the key lost its copy of the wallet's domain key (docs/security-whitepaper.md, Section 8.4)
 *
 * Read after `heldGrant`, which holds the user's grant locked. `lockWallet` locks every grant before it drops the copies, so the copy can't be dropped before a write checked against it is stored
 */
async function keyAccess(
  apiKeyId: string,
  walletId: string,
  executor: Executor,
): Promise<string | undefined> {
  const [held] = await executor
    .select({ accessLevel: apiKeyWallets.accessLevel })
    .from(apiKeyWallets)
    .where(
      and(
        eq(apiKeyWallets.apiKeyId, apiKeyId),
        eq(apiKeyWallets.walletId, walletId),
        isNotNull(apiKeyWallets.encDomainKey),
      ),
    )
  return held?.accessLevel
}

/**
 * Returns true if `caller` holds a grant on `walletId` that wasn't dropped, and, for an API key, still holds a copy of its domain key. Used by every table scoped to a wallet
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
  checkUnlocked(caller, grant.lock)
  if (caller.apiKeyId) {
    return (await keyAccess(caller.apiKeyId, walletId, executor)) !== undefined
  }
  return true
}

/**
 * Returns true if `caller` holds a write grant on `walletId` that wasn't dropped, and, for an API key, the key may write too (docs/security-whitepaper.md, Sections 8.2 and 8.4)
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
  checkUnlocked(caller, grant.lock)
  if (
    caller.apiKeyId &&
    (await keyAccess(caller.apiKeyId, walletId, executor)) !== 'write'
  ) {
    return false
  }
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
  checkUnlocked(caller, grant?.lock)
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
 * Get the owner of `walletId`, meaning the user who issued their own grant on it, even if they dropped it since
 */
export async function walletOwner(
  walletId: string,
  executor: Executor,
): Promise<string | undefined> {
  const [grant] = await executor
    .select({ userId: walletGrants.userId })
    .from(walletGrants)
    .where(
      and(
        eq(walletGrants.walletId, walletId),
        eq(walletGrants.userId, walletGrants.grantedBy),
      ),
    )
    .limit(1)
  return grant?.userId
}

/**
 * Returns true if `domainId` is the caller's user id. Used by tables scoped to a user
 *
 * An API key never reaches it, since it holds what is sealed under the user key and the grants that share wallets (docs/security-whitepaper.md, Section 8.4)
 */
export async function isOwnDomain(
  caller: Caller,
  domainId: string,
): Promise<boolean> {
  return !caller.apiKeyId && caller.userId === domainId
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
 * Get the budgets among `ids` that exist in `walletId`. Null ids are skipped
 */
export function accessibleBudgets(
  walletId: string,
  ids: (string | null | undefined)[],
  executor: Executor,
): Promise<Set<string>> {
  return inWallet(
    walletId,
    budgets,
    budgets.id,
    budgets.walletId,
    ids,
    executor,
  )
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
 * Throw a ProtectionError if a foreign key of an incoming row is empty or points outside the domain
 *
 * @param accessible The targets in the domain, from one of the `accessible` functions
 * @param id The value the client sent
 * @param message Error message when the target isn't in the domain
 */
export function assertAccessible(
  accessible: Set<string>,
  id: string | null | undefined,
  message: string,
) {
  if (!id || !accessible.has(id)) {
    throw new ProtectionError(message)
  }
}

/**
 * Throw a ProtectionError if a foreign key of an incoming row points outside the domain. We accept null, and a column the client left out
 */
export function assertAccessibleOptional(
  accessible: Set<string>,
  id: string | null | undefined,
  message: string,
) {
  if (id !== null && id !== undefined) {
    assertAccessible(accessible, id, message)
  }
}

/**
 * Get a `refuse` for a domain type. It refuses a row marked `rotating` when the session no longer holds the rotation lock of the row's wallet (docs/security-whitepaper.md, Section 8.3)
 *
 * Once another session took the rotation over, nobody else will ever hold that key
 *
 * @param walletOf The wallet whose key seals the row `id` of the domain `domainId`
 */
export function refuseLostRotations(
  walletOf: (domainId: string, id: string) => string,
): NonNullable<SyncDomainTypeInput['refuse']> {
  return async (caller, domainId, config, rows, executor) => {
    const marked = new Map(
      rows
        .filter((row) => row.rotating === true)
        .map((row) => {
          const id = row[config.keys.id] as string
          return [id, walletOf(domainId, id)]
        }),
    )
    if (marked.size === 0) {
      return []
    }
    // the access checks locked the grants of these wallets. A takeover waits for those grant locks, so the rotation lock can't move before we commit
    const walletIds = [...new Set(marked.values())]
    const locks = await rotationLocks(walletIds, executor)
    // lease of each marked wallet's lock, for the wallets whose lock the session doesn't hold
    const lost = new Map<string, string | null>()
    for (const walletId of walletIds) {
      const lock = locks.find((l) => l.walletId === walletId)
      if (lock?.sessionId !== caller.sessionId) {
        lost.set(walletId, lock?.leaseId ?? null)
      }
    }
    return [...marked]
      .filter(([, walletId]) => lost.has(walletId))
      .map(([id, walletId]) => ({
        table: config.name,
        id,
        error: new WalletLockedError(
          'This session no longer holds the rotation lock of this wallet',
          lost.get(walletId)!,
        ),
      }))
  }
}
