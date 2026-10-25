import { eq } from 'drizzle-orm'
import { accounts, planned, plannedLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessibleLabels, accessiblePlanned, assertAccessible } from './access'

export const plannedLabelsSync = defineSyncTable({
  name: 'planned_labels',
  table: plannedLabels,
  columns: {
    id: plannedLabels.id,
    opTime: plannedLabels.opTime,
    deleted: plannedLabels.deleted,
    syncedAt: plannedLabels.syncedAt,
    domain: accounts.walletId,
  },
  domainType: walletDomain,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedLabels.plannedId))
      .innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const [plannedIds, labelIds] = await Promise.all([
      accessiblePlanned(
        domainId,
        rows.map((r) => r.plannedId),
        executor,
      ),
      accessibleLabels(
        domainId,
        rows.map((r) => r.labelId),
        executor,
      ),
    ])

    for (const row of rows) {
      assertAccessible(
        plannedIds,
        row.plannedId,
        'Tried to label invalid planned payment',
      )
      assertAccessible(
        labelIds,
        row.labelId,
        'Tried to attach invalid label to planned payment',
      )
    }
    return rows
  },
})
