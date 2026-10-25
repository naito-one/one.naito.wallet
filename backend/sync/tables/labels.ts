import { labels } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { walletDomain } from './domains'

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
  domainType: walletDomain,
  protect: eachRow(async (domainId, row) => {
    // the user can't move the row to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  }),
})
