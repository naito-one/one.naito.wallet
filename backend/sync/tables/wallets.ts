import { eq, not } from 'drizzle-orm'
import { wallets, walletGrants } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import {
  canClaimWallet,
  canWriteWallet,
  isOwnDomain,
  ownsWallet,
} from './access'

/**
 * The domain of wallets is the user id, from the wallet_grants table.
 *
 * To sync wallets, you give the id of the user who's wallets you want to see. In practice, you can only see your own wallets, so domain id = user id.
 */
export const walletsSync = defineSyncTable({
  name: 'wallets',
  table: wallets,
  columns: {
    id: wallets.id,
    opTime: wallets.opTime,
    deleted: wallets.deleted,
    syncedAt: wallets.syncedAt,
    domain: walletGrants.userId,
  },
  canAccess: isOwnDomain,
  canWrite: isOwnDomain,
  joinDomain(query) {
    return query.innerJoin(walletGrants, eq(walletGrants.walletId, wallets.id))
  },
  visible: not(walletGrants.deleted),
  async protect(domainId, row, oldRow, caller) {
    // the owner deleting the wallet is them leaving it, which a rotation lock doesn't stop (docs/security-whitepaper.md, Section 8.3)
    if (row.deleted && (await ownsWallet(caller.userId, row.id))) {
      return row
    }
    // wallet has a many-to-many relationship through wallet_grants, so there are no fields the user could overwrite here to relocate the wallet
    // a wallet nobody holds yet is one being created, whose claim is uploaded right after it
    const [canWrite, canClaim] = await Promise.all([
      canWriteWallet(caller, row.id),
      canClaimWallet(row.id),
    ])
    if (!canWrite && !canClaim) {
      throw new ProtectionError('Tried to write to a wallet you can only read')
    }
    return row
  },
})
