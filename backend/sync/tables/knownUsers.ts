import { knownUsers } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { userDomain } from './domains'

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
  domainType: userDomain,
  protect: eachRow(async (domainId, row) => {
    if (row.ownerId !== domainId) {
      throw new ProtectionError(
        "Tried to write an entry into someone else's list",
      )
    }
    return row
  }),
})
