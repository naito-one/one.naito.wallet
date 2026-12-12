import { seenTips } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { userDomain } from './domains'

/**
 * The domain is the owner's user id, so a user only syncs their own tips
 */
export const seenTipsSync = defineSyncTable({
  name: 'seen_tips',
  table: seenTips,
  columns: {
    id: seenTips.id,
    opTime: seenTips.opTime,
    deleted: seenTips.deleted,
    syncedAt: seenTips.syncedAt,
    domain: seenTips.ownerId,
  },
  domainType: userDomain,
  protect: eachRow(async (domainId, row) => {
    if (row.ownerId !== domainId) {
      throw new ProtectionError(
        "Tried to write a seen tip into someone else's list",
      )
    }
    return row
  }),
})
