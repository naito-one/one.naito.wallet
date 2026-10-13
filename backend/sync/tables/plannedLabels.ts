import { eq } from 'drizzle-orm'
import { accounts, planned, plannedLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  accessibleLabels,
  accessiblePlanned,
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

    return writes.map(({ row, oldRow }) => ({
      ...row,
      // moving to another target is allowed when it is in this wallet
      plannedId: keepOrRestore(
        plannedIds,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to label invalid planned payment',
      ),
      labelId: keepOrRestore(
        labelIds,
        row.labelId,
        oldRow?.labelId,
        'Tried to attach invalid label to planned payment',
      ),
    }))
  },
})
