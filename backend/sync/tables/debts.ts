import { debts } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { walletDomain } from './domains'

export const debtsSync = defineSyncTable({
  name: 'debts',
  table: debts,
  columns: {
    id: debts.id,
    opTime: debts.opTime,
    deleted: debts.deleted,
    syncedAt: debts.syncedAt,
    domain: debts.walletId,
  },
  domainType: walletDomain,
  protect: eachRow(async (domainId, row) => {
    if (row.walletId !== domainId) {
      throw new ProtectionError('Tried to move the row to another wallet')
    }
    return row
  }),
})
