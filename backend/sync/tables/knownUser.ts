import { knownUser } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { isOwnDomain } from './access'

/**
 * The domain of known users is the owner's user id: you sync your own known-users list and nobody else's
 */
export const knownUserSync = defineSyncTable({
  name: 'known_user',
  table: knownUser,
  columns: {
    id: knownUser.id,
    opTime: knownUser.opTime,
    deleted: knownUser.deleted,
    syncedAt: knownUser.syncedAt,
    domain: knownUser.ownerId,
  },
  canAccess: isOwnDomain,
  canWrite: isOwnDomain,
  async protect(domainId, row) {
    // prevent the user from writing an entry into someone else's list
    return {
      ...row,
      ownerId: domainId,
    }
  },
})
