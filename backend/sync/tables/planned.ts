import { eq } from 'drizzle-orm'
import { accounts, planned } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  canAccessAccount,
  canAccessCategory,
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
    const [canAccount, canCategory] = await Promise.all([
      canAccessAccount(domainId, row.accountId, executor),
      canAccessCategory(domainId, row.categoryId, executor),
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
      categoryId: keepOrRestore(
        canCategory,
        row.categoryId,
        oldRow?.categoryId,
        'Tried to create planned payment in invalid category',
      ),
    }
  },
})
