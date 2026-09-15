import { debt } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const debtSync = defineSyncTable({
  name: 'debt',
  table: debt,
  columns: {
    id: debt.id,
    opTime: debt.opTime,
    deleted: debt.deleted,
    syncedAt: debt.syncedAt,
    domain: debt.walletId,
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
