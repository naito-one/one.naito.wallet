import { and, eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { createLocalStore } from '~/sync/store'
import { forgetDomainKey } from './session'

/**
 * Delete a wallet for everyone who holds it if `accessLevel` lets us write to it, or else "leave" it by deleting our grant. Either way, everything in it is removed from this device except orphan data
 */
export async function deleteWallet(
  userId: string,
  walletId: string,
  accessLevel: schema.WalletAccess['accessLevel'],
) {
  if (accessLevel === 'write') {
    // soft delete. we have write access, so it will sync to the server
    await db
      .update(schema.wallet)
      .set({ deleted: true })
      .where(eq(schema.wallet.id, walletId))
  } else {
    // we don't have write access, so we have to hard delete locally. if we only soft deleted, upon getting granted access again, it would stay soft deleted and unaccessible. hard deleting forces it to be syned gain
    await db.transaction(async (tx) => {
      await tx
        .update(schema.walletAccess)
        .set({ deleted: true })
        .where(
          and(
            eq(schema.walletAccess.walletId, walletId),
            eq(schema.walletAccess.userId, userId),
          ),
        )
      await tx.delete(schema.wallet).where(eq(schema.wallet.id, walletId))
    })
    forgetDomainKey(walletId)
  }
  // TODO: to prevent orphaned data, although it seems silly to download in order to delete, we need to settle all the intermediary tables first
  await createLocalStore(db).forgetWalletContents(walletId)
}
