import { category } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessCategory, canAccessWallet, keepOrRestore } from './access'

export const categorySync = defineSyncTable({
  table: category,
  columns: {
    id: category.id,
    opTime: category.opTime,
    deleted: category.deleted,
    domain: category.walletId,
  },
  canAccess: canAccessWallet,
  async protect(domainId, row, oldRow) {
    const canCategory =
      row.categoryId === null ||
      (await canAccessCategory(domainId, row.categoryId))

    return {
      ...row,
      // prevent the user from relocating to another wallet
      walletId: domainId,
      // still allow relocating if we own the parent category or it is now null
      categoryId: keepOrRestore(
        canCategory,
        row.categoryId,
        oldRow?.categoryId,
        'Tried to create category in invalid category',
      ),
    }
  },
})
