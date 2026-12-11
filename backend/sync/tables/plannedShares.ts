import { eq } from 'drizzle-orm'
import { accounts, planned, plannedShares } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessibleDebts, accessiblePlanned, assertAccessible } from './access'

export const plannedSharesSync = defineSyncTable({
  name: 'planned_shares',
  table: plannedShares,
  columns: {
    id: plannedShares.id,
    opTime: plannedShares.opTime,
    deleted: plannedShares.deleted,
    syncedAt: plannedShares.syncedAt,
    domain: accounts.walletId,
  },
  domainType: walletDomain,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedShares.plannedId))
      .innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const [plannedIds, debtIds] = await Promise.all([
      accessiblePlanned(
        domainId,
        rows.map((r) => r.plannedId),
        executor,
      ),
      accessibleDebts(
        domainId,
        rows.map((r) => r.debtId),
        executor,
      ),
    ])

    for (const row of rows) {
      assertAccessible(
        plannedIds,
        row.plannedId,
        'Tried to share invalid planned payment',
      )
      assertAccessible(
        debtIds,
        row.debtId,
        'Tried to share planned payment on invalid debt',
      )
    }
    return rows
  },
})
