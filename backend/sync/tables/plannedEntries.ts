import { eq } from 'drizzle-orm'
import { accounts, planned, plannedEntries } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessiblePlanned, assertAccessible } from './access'

export const plannedEntriesSync = defineSyncTable({
  name: 'planned_entries',
  table: plannedEntries,
  columns: {
    id: plannedEntries.id,
    opTime: plannedEntries.opTime,
    deleted: plannedEntries.deleted,
    syncedAt: plannedEntries.syncedAt,
    domain: accounts.walletId,
  },
  domainType: walletDomain,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedEntries.plannedId))
      .innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const plannedIds = await accessiblePlanned(
      domainId,
      rows.map((r) => r.plannedId),
      executor,
    )

    for (const row of rows) {
      assertAccessible(
        plannedIds,
        row.plannedId,
        'Tried to put planned entry on invalid planned payment',
      )
    }
    return rows
  },
})
