import { accounts } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { ProtectionError } from '../types'
import { walletDomain } from './domains'

export const accountsSync = defineSyncTable({
  name: 'accounts',
  table: accounts,
  columns: {
    id: accounts.id,
    opTime: accounts.opTime,
    deleted: accounts.deleted,
    syncedAt: accounts.syncedAt,
    domain: accounts.walletId,
  },
  domainType: walletDomain,
  protect: eachRow(async (domainId, row) => {
    if (row.walletId !== domainId) {
      throw new ProtectionError('Tried to move the row to another wallet')
    }
    return row
  }),
})
