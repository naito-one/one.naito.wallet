import { walletAccess } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { canClaimWallet } from './access'

/**
 * The domain of access grants is the grantee's user id: you sync the grants made to you, so a change to what you can access reaches you live
 *
 * A grant is immutable once issued, and issuing one to another user is a sharing operation rather than a write on their stream, so the only change this accepts on an existing row is the grantee dropping their own access
 */
export const walletAccessSync = defineSyncTable({
  table: walletAccess,
  columns: {
    id: walletAccess.id,
    opTime: walletAccess.opTime,
    deleted: walletAccess.deleted,
    domain: walletAccess.userId,
  },
  async canAccess(userId, domainId) {
    return userId === domainId
  },
  async protect(domainId, row, oldRow) {
    if (oldRow) {
      return {
        ...oldRow,
        opTime: row.opTime,
        deleted: row.deleted,
      }
    }

    // the only grant you may issue to yourself is on a wallet nobody holds yet, which is how creating a wallet claims it. anything else would hand you the ciphertext of a wallet you were never shared
    // a wallet left unclaimed does not linger: one with no grant at all is collected by a task, see docs/decisions.md
    if (!(await canClaimWallet(row.walletId))) {
      throw new ProtectionError(
        'Tried to grant yourself access to an already claimed wallet',
      )
    }

    return {
      ...row,
      userId: domainId,
      grantedBy: domainId,
    }
  },
})
