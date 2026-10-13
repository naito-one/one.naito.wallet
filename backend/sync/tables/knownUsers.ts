import { knownUsers } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { isOwnDomain } from './access'

/**
 * The domain is the owner's user id, so a user only syncs their own known users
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
  protect: eachRow(async (domainId, row) => {
    // prevent the user from writing an entry into someone else's list
    return {
      ...row,
      ownerId: domainId,
    }
  }),
})
