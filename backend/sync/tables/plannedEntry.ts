import { eq } from 'drizzle-orm'
import { account, planned, plannedEntry } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessPlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const plannedEntrySync = defineSyncTable({
  name: 'planned_entry',
  table: plannedEntry,
  columns: {
    id: plannedEntry.id,
    opTime: plannedEntry.opTime,
    deleted: plannedEntry.deleted,
    syncedAt: plannedEntry.syncedAt,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedEntry.plannedId))
      .innerJoin(account, eq(account.id, planned.accountId))
  },
  async protect(domainId, row, oldRow) {
    const canPlanned = await canAccessPlanned(domainId, row.plannedId)

    return {
      ...row,
      // still allow relocating if we own the planned payment
      plannedId: keepOrRestore(
        canPlanned,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to create planned entry on invalid planned payment',
      ),
    }
  },
})
