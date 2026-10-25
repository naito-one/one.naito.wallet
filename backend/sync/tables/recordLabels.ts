import { eq } from 'drizzle-orm'
import { accounts, records, recordLabels } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import { accessibleLabels, accessibleRecords, assertAccessible } from './access'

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
  domainType: walletDomain,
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

    for (const row of rows) {
      assertAccessible(recordIds, row.recordId, 'Tried to label invalid record')
      assertAccessible(
        labelIds,
        row.labelId,
        'Tried to attach invalid label to record',
      )
    }
    return rows
  },
})
