import { eq } from 'drizzle-orm'
import { account, planned, plannedLabel } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessLabel,
  canAccessPlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const plannedLabelSync = defineSyncTable({
  name: 'planned_label',
  table: plannedLabel,
  columns: {
    id: plannedLabel.id,
    opTime: plannedLabel.opTime,
    deleted: plannedLabel.deleted,
    syncedAt: plannedLabel.syncedAt,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(planned, eq(planned.id, plannedLabel.plannedId))
      .innerJoin(account, eq(account.id, planned.accountId))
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
