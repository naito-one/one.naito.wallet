import { eq } from 'drizzle-orm'
import { accounts, planned, plannedLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessLabel,
  canAccessPlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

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
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedLabels.plannedId))
      .innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, row, oldRow) {
    const [canPlanned, canLabel] = await Promise.all([
      canAccessPlanned(domainId, row.plannedId),
      canAccessLabel(domainId, row.labelId),
    ])

    return {
      ...row,
      // still allow relocating if we own the target
      plannedId: keepOrRestore(
        canPlanned,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to label invalid planned payment',
      ),
      labelId: keepOrRestore(
        canLabel,
        row.labelId,
        oldRow?.labelId,
        'Tried to attach invalid label to planned payment',
      ),
    }
  },
})
