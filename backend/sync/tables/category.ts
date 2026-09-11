import { category } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { canAccessCategory, canAccessWallet } from './access'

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
    let canCategory = true
    if (row.categoryId) {
      canCategory = await canAccessCategory(domainId, row.categoryId)
      // no old value to fix the row ? throw an error
      if (!canCategory && !oldRow) {
        throw new ProtectionError(
          'Tried to create category in invalid category',
        )
      }
    }
    return {
      ...row,
      // prevent the user from relocating to another wallet
      walletId: domainId,
      // still allow relocating if we own the category or it is now null
      // @ts-ignore TypeScript doesn't realize if canCategory is false, oldRow cannot be undefined (we would have thrown above)
      categoryId: canCategory ? row.categoryId : oldRow.categoryId,
    }
  },
})
