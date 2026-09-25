import { and, eq, not, or } from 'drizzle-orm'
import { wallets, walletGrants } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { canWriteWallet, isOwnDomain, ownsWallet, walletExists } from './access'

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
  visible: and(
    not(walletGrants.deleted),
    // the owner is the only one told their wallet is deleted. to everyone else it reads as their access being revoked, so the copy on their device stays until they choose to keep it or drop it
    or(not(wallets.deleted), eq(walletGrants.grantedBy, walletGrants.userId)),
  ),
  async protect(domainId, row, oldRow, caller, executor) {
    // the rotation flag is the server's. the `replace_wallet_if_newer` trigger restores it on every update, and this covers the row being created, where no update trigger runs
    row.rotating = oldRow?.rotating ?? false
    // the owner deleting the wallet is them leaving it, which a rotation lock doesn't stop (docs/security-whitepaper.md, Section 8.3)
    if (row.deleted && (await ownsWallet(caller.userId, row.id, executor))) {
      return row
    }
    // wallet has a many-to-many relationship through wallet_grants, so there are no fields the user could overwrite here to relocate the wallet
    // a wallet not stored yet is one being created, whose claim is uploaded right after it. once stored, only its claim makes it writable, so nobody else can overwrite it before. `oldRow` can't tell, since the stream reaches a wallet through its grants and an unclaimed one has none
    const [canWrite, exists] = await Promise.all([
      canWriteWallet(caller, row.id, executor),
      walletExists(row.id, executor),
    ])
    if (!canWrite && exists) {
      throw new ProtectionError('Tried to write to a wallet you can only read')
    }
    return row
  },
})
