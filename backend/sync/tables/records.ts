import { eq } from 'drizzle-orm'
import { accounts, records } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import {
  accessibleAccounts,
  accessibleCategories,
  accessibleDebts,
  accessiblePlanned,
  assertAccessible,
  assertAccessibleOptional,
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
  domainType: walletDomain,
  joinDomain(query) {
    return query.innerJoin(accounts, eq(accounts.id, records.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    // we don't check transferId, because the other half of a transfer arrives in the same batch and isn't stored yet (docs/living/decisions.md)
    const rows = writes.map(({ row }) => row)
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

    for (const row of rows) {
      assertAccessible(
        accountIds,
        row.accountId,
        'Tried to put record in invalid account',
      )
      assertAccessible(
        categoryIds,
        row.categoryId,
        'Tried to put record in invalid category',
      )
      assertAccessibleOptional(
        debtIds,
        row.debtId,
        'Tried to book record on invalid debt',
      )
      assertAccessibleOptional(
        plannedIds,
        row.plannedId,
        'Tried to create record from invalid planned payment',
      )
    }
    return rows
  },
})
