import { eq } from 'drizzle-orm'
import { accounts, planned, plannedEntries } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  accessiblePlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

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
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedEntries.plannedId))
      .innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    const plannedIds = await accessiblePlanned(
      domainId,
      writes.map(({ row }) => row.plannedId),
      executor,
    )

    return writes.map(({ row, oldRow }) => ({
      ...row,
      // moving to another planned payment is allowed when it is in this wallet
      plannedId: keepOrRestore(
        plannedIds,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to create planned entry on invalid planned payment',
      ),
    }))
  },
})
