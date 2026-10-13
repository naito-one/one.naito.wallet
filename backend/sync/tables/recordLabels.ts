import { eq } from 'drizzle-orm'
import { accounts, records, recordLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  accessibleLabels,
  accessibleRecords,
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
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
    const [recordIds, labelIds] = await Promise.all([
      accessibleRecords(
        domainId,
        rows.map((r) => r.recordId),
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
      recordId: keepOrRestore(
        recordIds,
        row.recordId,
        oldRow?.recordId,
        'Tried to label invalid record',
      ),
      labelId: keepOrRestore(
        labelIds,
        row.labelId,
        oldRow?.labelId,
        'Tried to attach invalid label to record',
      ),
    }))
  },
})
