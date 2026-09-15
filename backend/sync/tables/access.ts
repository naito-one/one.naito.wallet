import { and, eq, not } from 'drizzle-orm'
import { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { db } from '../../db/database'
import {
  account,
  category,
  debt,
  label,
  planned,
  record,
  walletAccess,
} from '../../db/schema'
import { ProtectionError } from '../types'

// TODO: would want to cache these because they might get called a lot if you are bulk inserting, but they guarantee integrity, so they should be rechecked everytime
// probably just need an alternative endpoint for bulk insert (when rotating keys) that only checks once then does everything in a transaction

/**
 * Whether the row `id` names `walletId` in its own `wallet_id` column. False if the row doesn't exist
 */
async function inWallet(
  walletId: string,
  table: PgTable,
  idColumn: PgColumn,
  walletIdColumn: PgColumn,
  id: string,
): Promise<boolean> {
  const rows = await db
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
): Promise<boolean> {
  const rows = await db
    .select({ walletId: account.walletId })
    .from(table)
    .innerJoin(account, eq(account.id, accountIdColumn))
    .where(eq(idColumn, id))
    .limit(1)
  return rows[0]?.walletId === walletId
}

/**
 * Whether `userId` holds a grant to wallet `walletId` that hasn't been dropped, shared by every table who has a walletId column
 *
 * This decides only whether the sync engine routes ciphertext to a user. It is not the security boundary, which is whether they hold a key that decrypts it. See docs/security-whitepaper.md
 */
export async function canAccessWallet(
  userId: string,
  walletId: string,
): Promise<boolean> {
  return (
    (
      await db
        .select()
        .from(walletAccess)
        .where(
          and(
            eq(walletAccess.userId, userId),
            eq(walletAccess.walletId, walletId),
            not(walletAccess.deleted),
          ),
        )
        .limit(1)
    ).length > 0
  )
}

/**
 * Whether `userId` holds a grant to wallet `walletId` that hasn't been dropped and lets them write (docs/security-whitepaper.md, Section 8.2)
 *
 * Unlike `canAccessWallet`, this is the one access decision the server makes rather than a routing one: a read-only holder has the domain key and could seal a valid row
 */
export async function canWriteWallet(
  userId: string,
  walletId: string,
): Promise<boolean> {
  return (
    (
      await db
        .select({ id: walletAccess.id })
        .from(walletAccess)
        .where(
          and(
            eq(walletAccess.userId, userId),
            eq(walletAccess.walletId, walletId),
            eq(walletAccess.accessLevel, 'write'),
            not(walletAccess.deleted),
          ),
        )
        .limit(1)
    ).length > 0
  )
}

/**
 * Whether `domainId` is the user themselves, for a table scoped to a user rather than a wallet
 */
export async function isOwnDomain(
  userId: string,
  domainId: string,
): Promise<boolean> {
  return userId === domainId
}

/**
 * Whether `walletId` has no access grant at all, which is the case for a wallet the client has just created and is about to claim by granting itself access
 *
 * A dropped grant still counts, so a wallet everyone has left can't be claimed by someone new
 */
export async function canClaimWallet(walletId: string): Promise<boolean> {
  return (
    (
      await db
        .select({ walletId: walletAccess.walletId })
        .from(walletAccess)
        .where(eq(walletAccess.walletId, walletId))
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
): Promise<boolean> {
  return inWallet(walletId, account, account.id, account.walletId, accountId)
}

/**
 * Will return false if the category doesn't exist or if it isn't linked to the given walletId
 */
export function canAccessCategory(
  walletId: string,
  categoryId: string,
): Promise<boolean> {
  return inWallet(
    walletId,
    category,
    category.id,
    category.walletId,
    categoryId,
  )
}

/**
 * Will return false if the label doesn't exist or if it isn't linked to the given walletId
 */
export function canAccessLabel(
  walletId: string,
  labelId: string,
): Promise<boolean> {
  return inWallet(walletId, label, label.id, label.walletId, labelId)
}

/**
 * Will return false if the debt doesn't exist or if it isn't linked to the given walletId
 */
export function canAccessDebt(
  walletId: string,
  debtId: string,
): Promise<boolean> {
  return inWallet(walletId, debt, debt.id, debt.walletId, debtId)
}

/**
 * Will return false if the planned payment doesn't exist or if its account isn't linked to the given walletId
 */
export function canAccessPlanned(
  walletId: string,
  plannedId: string,
): Promise<boolean> {
  return inWalletThroughAccount(
    walletId,
    planned,
    planned.id,
    planned.accountId,
    plannedId,
  )
}

/**
 * Will return false if the record doesn't exist or if its account isn't linked to the given walletId
 */
export function canAccessRecord(
  walletId: string,
  recordId: string,
): Promise<boolean> {
  return inWalletThroughAccount(
    walletId,
    record,
    record.id,
    record.accountId,
    recordId,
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
