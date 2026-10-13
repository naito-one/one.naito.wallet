import { labels } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const labelsSync = defineSyncTable({
  name: 'labels',
  table: labels,
  columns: {
    id: labels.id,
    opTime: labels.opTime,
    deleted: labels.deleted,
    syncedAt: labels.syncedAt,
    domain: labels.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  protect: eachRow(async (domainId, row) => {
    // the user can't move the row to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  }),
})
