import { eq } from 'drizzle-orm'
import { account, record } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessAccount,
  canAccessCategory,
  canAccessDebt,
  canAccessPlanned,
  canAccessRecord,
  canAccessWallet,
  keepOrRestore,
} from './access'

export const recordSync = defineSyncTable({
  table: record,
  columns: {
    id: record.id,
    opTime: record.opTime,
    deleted: record.deleted,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  joinDomain(query) {
    return query.innerJoin(account, eq(account.id, record.accountId))
  },
  async protect(domainId, row, oldRow) {
    const [canAccount, canCategory, canDebt, canTransfer, canPlanned] =
      await Promise.all([
        canAccessAccount(domainId, row.accountId),
        canAccessCategory(domainId, row.categoryId),
        row.debtId === null || canAccessDebt(domainId, row.debtId),
        // TODO: the other half of a transfer created in the same batch isn't in the database yet when this runs, so the pair has to be linked by a later write
        row.transferId === null || canAccessRecord(domainId, row.transferId),
        row.plannedId === null || canAccessPlanned(domainId, row.plannedId),
      ])

    return {
      ...row,
      // still allow relocating if we own the target
      accountId: keepOrRestore(
        canAccount,
        row.accountId,
        oldRow?.accountId,
        'Tried to create record in invalid account',
      ),
      categoryId: keepOrRestore(
        canCategory,
        row.categoryId,
        oldRow?.categoryId,
        'Tried to create record in invalid category',
      ),
      debtId: keepOrRestore(
        canDebt,
        row.debtId,
        oldRow?.debtId,
        'Tried to create record on invalid debt',
      ),
      transferId: keepOrRestore(
        canTransfer,
        row.transferId,
        oldRow?.transferId,
        'Tried to create record paired with invalid record',
      ),
      plannedId: keepOrRestore(
        canPlanned,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to create record from invalid planned payment',
      ),
    }
  },
})
