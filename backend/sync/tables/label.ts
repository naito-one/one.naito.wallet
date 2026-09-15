import { label } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const labelSync = defineSyncTable({
  name: 'label',
  table: label,
  columns: {
    id: label.id,
    opTime: label.opTime,
    deleted: label.deleted,
    syncedAt: label.syncedAt,
    domain: label.walletId,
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
