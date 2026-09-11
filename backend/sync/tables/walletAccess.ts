import { walletAccess } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { canAccessWallet, canClaimWallet } from './access'

/**
 * The domain of access grants is the grantee's user id: you sync the grants made to you, so a change to what you can access reaches you live
 *
 * Every new grant is issued by the stream's user on their own stream: to themselves to claim a wallet nobody holds yet, or to someone else to share a wallet they hold, which lands the row in the grantee's domain. A grant is immutable once issued, so the only change this accepts on an existing row is the grantee dropping their own access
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

    // a grant to someone else shares a wallet you hold. it lands in their domain, which is how it reaches them live
    if (row.userId !== domainId) {
      if (!(await canAccessWallet(domainId, row.walletId))) {
        throw new ProtectionError('Tried to share a wallet you do not hold')
      }
      return {
        ...row,
        grantedBy: domainId,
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
      grantedBy: domainId,
    }
  },
})
