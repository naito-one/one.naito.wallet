import { eq } from 'drizzle-orm'
import { accounts, records } from '../../db/schema'
import { defineSyncTable } from '../registry'
import {
  accessibleAccounts,
  accessibleCategories,
  accessibleDebts,
  accessiblePlanned,
  canAccessWallet,
  canWriteWallet,
  keepOrRestore,
  keepOrRestoreOptional,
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
  async protect(domainId, writes, caller, executor) {
    // we don't check transferId, because the other half of a transfer arrives in the same batch and isn't stored yet (docs/decisions.md)
    const rows = writes.map(({ row }) => ({
      ...row,
      debtId: row.debtId ?? null,
      plannedId: row.plannedId ?? null,
    }))
    const [accountIds, categoryIds, debtIds, plannedIds] = await Promise.all([
      accessibleAccounts(
        domainId,
        rows.map((r) => r.accountId),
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
      accessiblePlanned(
        domainId,
        rows.map((r) => r.plannedId),
        executor,
      ),
    ])

    return rows.map((row, i) => ({
      ...row,
      // moving to another target is allowed when it is in this wallet
      accountId: keepOrRestore(
        accountIds,
        row.accountId,
        writes[i]!.oldRow?.accountId,
        'Tried to create record in invalid account',
      ),
      categoryId: keepOrRestore(
        categoryIds,
        row.categoryId,
        writes[i]!.oldRow?.categoryId,
        'Tried to create record in invalid category',
      ),
      debtId: keepOrRestoreOptional(
        debtIds,
        row.debtId,
        writes[i]!.oldRow?.debtId,
        'Tried to create record on invalid debt',
      ),
      plannedId: keepOrRestoreOptional(
        plannedIds,
        row.plannedId,
        writes[i]!.oldRow?.plannedId,
        'Tried to create record from invalid planned payment',
      ),
    }))
  },
})
