import { eq } from 'drizzle-orm'
import { wallet, walletAccess } from '../../db/schema'
import { defineSyncTable } from '../registry'

/**
 * The domain of wallets is the user id, from the wallet_access table.
 *
 * To sync wallets, you give the id of the user who's wallets you want to see. In practice, you can only see your own wallets, so domain id = user id.
 */
export const walletSync = defineSyncTable({
  name: 'wallet',
  table: wallet,
  columns: {
    id: wallet.id,
    opTime: wallet.opTime,
    deleted: wallet.deleted,
    syncedAt: wallet.syncedAt,
    domain: walletAccess.userId,
  },
  async canAccess(userId, domainId) {
    return userId === domainId
  },
  joinDomain(query) {
    return query.innerJoin(walletAccess, eq(walletAccess.walletId, wallet.id))
  },
  async protect(_, row) {
    // wallet has a many-to-many relationship through wallet_access, so there are no fields the user could overwrite here to relocate the wallet
    return row
  },
})
