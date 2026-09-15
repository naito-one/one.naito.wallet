import { walletAccess } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { canClaimWallet, canWriteWallet, isOwnDomain } from './access'

/**
 * Grants you hold, whoever issued them: your own wallets and the ones shared with you alike. The domain is the grantee, so a change to what you can access reaches you live
 *
 * The only grant you can create here is one to yourself on a wallet nobody holds yet, which is how creating a wallet works. The only change you can make to an existing one is setting it to deleted
 */
export const heldWalletAccessSync = defineSyncTable({
  name: 'wallet_access_held',
  table: walletAccess,
  columns: {
    id: walletAccess.id,
    opTime: walletAccess.opTime,
    deleted: walletAccess.deleted,
    syncedAt: walletAccess.syncedAt,
    domain: walletAccess.userId,
  },
  canAccess: isOwnDomain,
  // dropping a grant is allowed whatever its access level
  canWrite: isOwnDomain,
  async protect(domainId, row, oldRow) {
    // if editing, can only set deleted
    if (oldRow) {
      return {
        ...oldRow,
        opTime: row.opTime,
        deleted: row.deleted,
      }
    }

    // if creating, can only if claimable
    if (!(await canClaimWallet(row.walletId))) {
      throw new ProtectionError(
        'Tried to grant yourself access to an already claimed wallet',
      )
    }

    // can only claim for yourself, by yourself
    return {
      ...row,
      userId: domainId,
      grantedBy: domainId,
    }
  },
})

/**
 * Grants you issued, the one you gave yourself when claiming a wallet included. The domain is the grantor: sharing a wallet, unsharing it and rotating its key are all writes here
 *
 * Every write needs you to hold the wallet it names with write access, so a wallet has to be claimed before it can be shared, and a read-only holder can't hand out access of any level
 */
export const issuedWalletAccessSync = defineSyncTable({
  name: 'wallet_access_issued',
  table: walletAccess,
  columns: {
    id: walletAccess.id,
    opTime: walletAccess.opTime,
    deleted: walletAccess.deleted,
    syncedAt: walletAccess.syncedAt,
    domain: walletAccess.grantedBy,
  },
  canAccess: isOwnDomain,
  canWrite: isOwnDomain,
  async protect(domainId, row) {
    // can only create/edit if can write to the referenced wallet
    if (!(await canWriteWallet(domainId, row.walletId))) {
      throw new ProtectionError(
        'Tried to issue a grant on a wallet you cannot write to',
      )
    }

    // can only grant by yourself
    return {
      ...row,
      grantedBy: domainId,
    }
  },
})
