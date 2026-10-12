import { eq } from 'drizzle-orm'
import { accounts, records } from '../../db/schema'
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

export const recordsSync = defineSyncTable({
  name: 'records',
  table: records,
  columns: {
    id: records.id,
    opTime: records.opTime,
    deleted: records.deleted,
    syncedAt: records.syncedAt,
    domain: accounts.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query.innerJoin(accounts, eq(accounts.id, records.accountId))
  },
  async protect(domainId, row, oldRow, caller, executor) {
    // we don't check transferId, because the other half of a transfer arrives in the same batch and isn't stored yet (docs/decisions.md)
    const [canAccount, canCategory, canDebt, canPlanned] = await Promise.all([
      canAccessAccount(domainId, row.accountId, executor),
      canAccessCategory(domainId, row.categoryId, executor),
      row.debtId === null || canAccessDebt(domainId, row.debtId, executor),
      row.plannedId === null ||
        canAccessPlanned(domainId, row.plannedId, executor),
    ])

    return {
      ...row,
      // moving to another target is allowed when it is in this wallet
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
