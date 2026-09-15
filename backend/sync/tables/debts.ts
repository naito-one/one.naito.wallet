import { debts } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const debtsSync = defineSyncTable({
  name: 'debts',
  table: debts,
  columns: {
    id: debts.id,
    opTime: debts.opTime,
    deleted: debts.deleted,
    syncedAt: debts.syncedAt,
    domain: debts.walletId,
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
