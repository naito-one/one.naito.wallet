import { eq } from 'drizzle-orm'
import { account, record } from '../../db/schema'
import { defineSyncTable } from '../registry'
import { canAccessAccount, canAccessWallet } from './access'
import { ProtectionError } from '../types'

export const accountSync = defineSyncTable({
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
    const canAccount = await canAccessAccount(domainId, row.accountId)
    // no old value to fix the row ? throw an error
    if (!canAccount && !oldRow) {
      throw new ProtectionError('Tried to create record in invalid account')
    }
    // TODO: check all other foreign keys of record (category, debt, transfer, planned) in the same way
    return {
      ...row,
      // still allow relocating if we own the account
      // @ts-ignore TypeScript doesn't realize if canAccount is false, oldRow cannot be undefined (we would have thrown above)
      accountId: canAccount ? row.accountId : oldRow.accountId,
    }
  },
})
