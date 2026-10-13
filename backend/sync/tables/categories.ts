import { categories } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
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
  protect: eachRow(async (domainId, row) => {
    // we don't check categoryId, because a parent can arrive in the same batch as its children (docs/decisions.md)
    return {
      ...row,
      // the user can't move the row to another wallet
      walletId: domainId,
    }
  }),
})
