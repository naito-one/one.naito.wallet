import { account } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const accountSync = defineSyncTable({
  name: 'account',
  table: account,
  columns: {
    id: account.id,
    opTime: account.opTime,
    deleted: account.deleted,
    syncedAt: account.syncedAt,
    domain: account.walletId,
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
