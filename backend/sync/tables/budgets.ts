import { budgets } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { ProtectionError } from '../types'
import { walletDomain } from './domains'
import { accessibleCategories, assertAccessibleOptional } from './access'

export const budgetsSync = defineSyncTable({
  name: 'budgets',
  table: budgets,
  columns: {
    id: budgets.id,
    opTime: budgets.opTime,
    deleted: budgets.deleted,
    syncedAt: budgets.syncedAt,
    domain: budgets.walletId,
  },
  domainType: walletDomain,
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const categoryIds = await accessibleCategories(
      domainId,
      rows.map((r) => r.categoryId),
      executor,
    )
    for (const row of rows) {
      if (row.walletId !== domainId) {
        throw new ProtectionError('Tried to move the row to another wallet')
      }
      assertAccessibleOptional(
        categoryIds,
        row.categoryId,
        'Tried to put budget in invalid category',
      )
    }
    return rows
  },
})
