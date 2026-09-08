import { and, eq } from "drizzle-orm";
import { db } from "../../db/database";
import { walletAccess } from "../../db/schema";

/**
 * Whether `userId` has been granted access to wallet `walletId`. Shared by every
 * table whose domain is (or belongs to) a wallet — see `sync/tables/wallet.ts`,
 * `account.ts`, `category.ts`.
 *
 * Note: this only tells the sync engine whether to route ciphertext to this user.
 * It is not the security boundary — the security boundary is whether they hold a
 * key that decrypts it (see `docs/access-control.md`).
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
