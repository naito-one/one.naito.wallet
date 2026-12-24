import { categories } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { walletDomain } from './domains'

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
  domainType: walletDomain,
  protect: eachRow(async (domainId, row) => {
    // we don't check categoryId, because a parent can arrive in the same batch as its children (docs/living/decisions.md)
    if (row.walletId !== domainId) {
      throw new ProtectionError('Tried to move the row to another wallet')
    }
    return row
  }),
})
