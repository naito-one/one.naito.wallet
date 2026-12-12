import { eq } from 'drizzle-orm'
import { budgetLabels, budgets } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessibleBudgets, accessibleLabels, assertAccessible } from './access'

export const budgetLabelsSync = defineSyncTable({
  name: 'budget_labels',
  table: budgetLabels,
  columns: {
    id: budgetLabels.id,
    opTime: budgetLabels.opTime,
    deleted: budgetLabels.deleted,
    syncedAt: budgetLabels.syncedAt,
    domain: budgets.walletId,
  },
  domainType: walletDomain,
  joinDomain(query) {
    return query.innerJoin(budgets, eq(budgets.id, budgetLabels.budgetId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const [budgetIds, labelIds] = await Promise.all([
      accessibleBudgets(
        domainId,
        rows.map((r) => r.budgetId),
        executor,
      ),
      accessibleLabels(
        domainId,
        rows.map((r) => r.labelId),
        executor,
      ),
    ])

    for (const row of rows) {
      assertAccessible(budgetIds, row.budgetId, 'Tried to label invalid budget')
      assertAccessible(
        labelIds,
        row.labelId,
        'Tried to attach invalid label to budget',
      )
    }
    return rows
  },
})
