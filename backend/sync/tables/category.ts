import { category } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const categorySync = defineSyncTable({
  name: 'category',
  table: category,
  columns: {
    id: category.id,
    opTime: category.opTime,
    deleted: category.deleted,
    syncedAt: category.syncedAt,
    domain: category.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  async protect(domainId, row) {
    // categoryId is left unchecked, since a parent can arrive in the same batch as its children (docs/decisions.md)
    return {
      ...row,
      // prevent the user from relocating to another wallet
      walletId: domainId,
    }
  },
})
