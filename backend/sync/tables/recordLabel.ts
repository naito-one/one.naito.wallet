import { eq } from 'drizzle-orm'
import { account, record, recordLabel } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessLabel,
  canAccessRecord,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const recordLabelSync = defineSyncTable({
  name: 'record_label',
  table: recordLabel,
  columns: {
    id: recordLabel.id,
    opTime: recordLabel.opTime,
    deleted: recordLabel.deleted,
    syncedAt: recordLabel.syncedAt,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query
      .innerJoin(record, eq(record.id, recordLabel.recordId))
      .innerJoin(account, eq(account.id, record.accountId))
  },
  async protect(domainId, row, oldRow) {
    const [canRecord, canLabel] = await Promise.all([
      canAccessRecord(domainId, row.recordId),
      canAccessLabel(domainId, row.labelId),
    ])

    return {
      ...row,
      // still allow relocating if we own the target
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
