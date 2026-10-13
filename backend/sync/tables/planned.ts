import { eq } from 'drizzle-orm'
import { accounts, planned } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  accessibleAccounts,
  accessibleCategories,
  accessibleDebts,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
  keepOrRestoreOptional,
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
  async protect(domainId, writes, caller, executor) {
    // a column the client left out means null. checking access to `undefined` would refuse the row instead of accepting it without a link
    const rows = writes.map(({ row }) => ({
      ...row,
      toAccountId: row.toAccountId ?? null,
      debtId: row.debtId ?? null,
    }))
    const [accountIds, categoryIds, debtIds] = await Promise.all([
      accessibleAccounts(
        domainId,
        rows.flatMap((r) => [r.accountId, r.toAccountId]),
        executor,
      ),
      accessibleCategories(
        domainId,
        rows.map((r) => r.categoryId),
        executor,
      ),
      accessibleDebts(
        domainId,
        rows.map((r) => r.debtId),
        executor,
      ),
    ])

    return rows.map((row, i) => {
      const oldRow = writes[i]!.oldRow
      return {
        ...row,
        // moving to another target is allowed when it is in this wallet
        accountId: keepOrRestore(
          accountIds,
          row.accountId,
          oldRow?.accountId,
          'Tried to create planned payment in invalid account',
        ),
        toAccountId: keepOrRestoreOptional(
          accountIds,
          row.toAccountId,
          oldRow?.toAccountId,
          'Tried to point planned transfer at invalid account',
        ),
        categoryId: keepOrRestore(
          categoryIds,
          row.categoryId,
          oldRow?.categoryId,
          'Tried to create planned payment in invalid category',
        ),
        debtId: keepOrRestoreOptional(
          debtIds,
          row.debtId,
          oldRow?.debtId,
          'Tried to create planned payment on invalid debt',
        ),
      }
    })
  },
})
