import { eq } from 'drizzle-orm'
import { accounts, planned } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { walletDomain } from './domains'
import {
  accessibleAccounts,
  accessibleCategories,
  accessibleDebts,
  assertAccessible,
  assertAccessibleOptional,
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
  domainType: walletDomain,
  joinDomain(query) {
    return query.innerJoin(accounts, eq(accounts.id, planned.accountId))
  },
  async protect(domainId, writes, caller, executor) {
    const rows = writes.map(({ row }) => row)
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

    for (const row of rows) {
      assertAccessible(
        accountIds,
        row.accountId,
        'Tried to put planned payment in invalid account',
      )
      assertAccessibleOptional(
        accountIds,
        row.toAccountId,
        'Tried to point planned transfer at invalid account',
      )
      assertAccessible(
        categoryIds,
        row.categoryId,
        'Tried to put planned payment in invalid category',
      )
      assertAccessibleOptional(
        debtIds,
        row.debtId,
        'Tried to book planned payment on invalid debt',
      )
    }
    return rows
  },
})
