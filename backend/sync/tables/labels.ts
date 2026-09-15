import { labels } from '../../db/schema'
import { defineSyncTable } from '../registry'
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
  async protect(domainId, row) {
    // prevent the user from relocating to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  },
})
