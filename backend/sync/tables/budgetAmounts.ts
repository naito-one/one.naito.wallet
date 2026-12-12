import { eq } from 'drizzle-orm'
import { budgetAmounts, budgets } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessibleBudgets, assertAccessible } from './access'

export const budgetAmountsSync = defineSyncTable({
  name: 'budget_amounts',
  table: budgetAmounts,
  columns: {
    id: budgetAmounts.id,
    opTime: budgetAmounts.opTime,
    deleted: budgetAmounts.deleted,
    syncedAt: budgetAmounts.syncedAt,
    domain: budgets.walletId,
  },
  domainType: walletDomain,
  joinDomain(query) {
    return query.innerJoin(budgets, eq(budgets.id, budgetAmounts.budgetId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const budgetIds = await accessibleBudgets(
      domainId,
      rows.map((r) => r.budgetId),
      executor,
    )

    for (const row of rows) {
      assertAccessible(
        budgetIds,
        row.budgetId,
        'Tried to set the amount of invalid budget',
      )
    }
    return rows
  },
})
