import { and, eq } from "drizzle-orm";
import { db } from "../../db/database";
import { walletAccess } from "../../db/schema";

/**
 * Whether `userId` has been granted access to wallet `walletId`, shared by every table whose domain is, or belongs to, a wallet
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
  );
}
