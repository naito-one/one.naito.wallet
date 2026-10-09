import { eq } from 'drizzle-orm'
import { accounts, planned } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessAccount,
  canAccessCategory,
  canAccessDebt,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
} from './access'

export const plannedSync = defineSyncTable({
  name: 'planned',
  table: planned,
  columns: {
    id: planned.id,
    opTime: planned.opTime,
    deleted: planned.deleted,
    syncedAt: planned.syncedAt,
    domain: accounts.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query.innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, row, oldRow, caller, executor) {
    // a column the client left out is the same as one it sent as null, and asking whether the wallet holds `undefined` would refuse the row instead of accepting it as having no link
    const toAccountId = row.toAccountId ?? null
    const debtId = row.debtId ?? null
    const [canAccount, canToAccount, canCategory, canDebt] = await Promise.all([
      canAccessAccount(domainId, row.accountId, executor),
      toAccountId === null || canAccessAccount(domainId, toAccountId, executor),
      canAccessCategory(domainId, row.categoryId, executor),
      debtId === null || canAccessDebt(domainId, debtId, executor),
    ])

    return {
      ...row,
      // still allow relocating if we own the target
      accountId: keepOrRestore(
        canAccount,
        row.accountId,
        oldRow?.accountId,
        'Tried to create planned payment in invalid account',
      ),
      toAccountId: keepOrRestore(
        canToAccount,
        toAccountId,
        oldRow?.toAccountId,
        'Tried to point planned transfer at invalid account',
      ),
      categoryId: keepOrRestore(
        canCategory,
        row.categoryId,
        oldRow?.categoryId,
        'Tried to create planned payment in invalid category',
      ),
      debtId: keepOrRestore(
        canDebt,
        debtId,
        oldRow?.debtId,
        'Tried to create planned payment on invalid debt',
      ),
    }
  },
})
