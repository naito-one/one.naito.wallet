import { accounts } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const accountsSync = defineSyncTable({
  name: 'accounts',
  table: accounts,
  columns: {
    id: accounts.id,
    opTime: accounts.opTime,
    deleted: accounts.deleted,
    syncedAt: accounts.syncedAt,
    domain: accounts.walletId,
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
