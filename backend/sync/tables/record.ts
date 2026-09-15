import { eq } from 'drizzle-orm'
import { account, record } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessAccount,
  canAccessCategory,
  canAccessDebt,
  canAccessPlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const recordSync = defineSyncTable({
  name: 'record',
  table: record,
  columns: {
    id: record.id,
    opTime: record.opTime,
    deleted: record.deleted,
    syncedAt: record.syncedAt,
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query.innerJoin(account, eq(account.id, record.accountId))
  },
  async protect(domainId, row, oldRow) {
    // transferId is left unchecked, since the other half of a transfer arrives in the same batch and isn't stored yet (docs/decisions.md)
    const [canAccount, canCategory, canDebt, canPlanned] = await Promise.all([
      canAccessAccount(domainId, row.accountId),
      canAccessCategory(domainId, row.categoryId),
      row.debtId === null || canAccessDebt(domainId, row.debtId),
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
      plannedId: keepOrRestore(
        canPlanned,
        row.plannedId,
        oldRow?.plannedId,
        'Tried to create record from invalid planned payment',
      ),
    }
  },
})
