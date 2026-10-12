import { accounts } from '../../db/schema'
import { defineSyncTable } from '../registry'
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
  async protect(domainId, row) {
    // the user can't move the row to another wallet
    return {
      ...row,
      walletId: domainId,
    }
  },
})
