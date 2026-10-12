import { eq } from 'drizzle-orm'
import { accounts, records, recordLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessLabel,
  canAccessRecord,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const recordLabelsSync = defineSyncTable({
  name: 'record_labels',
  table: recordLabels,
  columns: {
    id: recordLabels.id,
    opTime: recordLabels.opTime,
    deleted: recordLabels.deleted,
    syncedAt: recordLabels.syncedAt,
    domain: accounts.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(records, eq(records.id, recordLabels.recordId))
      .innerJoin(accounts, eq(accounts.id, records.accountId))
  },
  async protect(domainId, row, oldRow, caller, executor) {
    const [canRecord, canLabel] = await Promise.all([
      canAccessRecord(domainId, row.recordId, executor),
      canAccessLabel(domainId, row.labelId, executor),
    ])

    return {
      ...row,
      // moving to another target is allowed when it is in this wallet
      recordId: keepOrRestore(
        canRecord,
        row.recordId,
        oldRow?.recordId,
        'Tried to label invalid record',
      ),
      labelId: keepOrRestore(
        canLabel,
        row.labelId,
        oldRow?.labelId,
        'Tried to attach invalid label to record',
      ),
    }
  },
})
