import { debts } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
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
  protect: eachRow(async (domainId, row) => {
    // the user can't move the row to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  }),
})
