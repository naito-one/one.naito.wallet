import { categories } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessWallet, canWriteWallet } from './access'

export const categoriesSync = defineSyncTable({
  name: 'categories',
  table: categories,
  columns: {
    id: categories.id,
    opTime: categories.opTime,
    deleted: categories.deleted,
    syncedAt: categories.syncedAt,
    domain: categories.walletId,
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
