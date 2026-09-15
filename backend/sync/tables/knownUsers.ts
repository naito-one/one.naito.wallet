import { knownUsers } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { isOwnDomain } from './access'

/**
 * The domain of known users is the owner's user id: you sync your own known-users list and nobody else's
 */
export const knownUsersSync = defineSyncTable({
  name: 'known_users',
  table: knownUsers,
  columns: {
    id: knownUsers.id,
    opTime: knownUsers.opTime,
    deleted: knownUsers.deleted,
    syncedAt: knownUsers.syncedAt,
    domain: knownUsers.ownerId,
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
