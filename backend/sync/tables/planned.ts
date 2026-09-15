import { eq } from 'drizzle-orm'
import { account, planned } from '../../db/schema'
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
    domain: account.walletId,
  },
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  joinDomain(query) {
    return query.innerJoin(account, eq(account.id, planned.accountId))
  },
  async protect(domainId, row, oldRow) {
    const [canAccount, canCategory] = await Promise.all([
      canAccessAccount(domainId, row.accountId),
      canAccessCategory(domainId, row.categoryId),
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
