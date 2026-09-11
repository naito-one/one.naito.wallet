import { and, eq } from 'drizzle-orm'
import { db } from '../../db/database'
import { account, category, walletAccess } from '../../db/schema'

// TODO: would want to cache these because they might get called a lot if you are bulk inserting, but they guarantee integrity, so they should be rechecked everytime
// probably just need an alternative endpoint for bulk insert (when rotating keys) that only checks once then does everything in a transaction

/**
 * Whether `userId` has been granted access to wallet `walletId`, shared by every table who has a walletId column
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
          ),
        )
    ).length > 0
  )
}

/**
 * Will return false if the account doesn't exist or if it isn't linked to the given walletId
 */
export async function canAccessAccount(
  walletId: string,
  accountId: string,
): Promise<boolean> {
  return (
    (
      await db
        .select({ walletId: account.walletId })
        .from(account)
        .where(eq(account.id, accountId))
    )[0]?.walletId === walletId
  )
}


/**
 * Will return false if the category doesn't exist or if it isn't linked to the given walletId
 */
export async function canAccessCategory(
  walletId: string,
  categoryId: string,
): Promise<boolean> {
  return (
    (
      await db
        .select({ walletId: account.walletId })
        .from(category)
        .where(eq(category.id, categoryId))
    )[0]?.walletId === walletId
  )
}
