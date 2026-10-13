import { walletGrants } from '../../db/schema'
import { MAX_CLOCK_SKEW } from '../../lib/shared'
import { defineSyncTable, eachRow } from '../registry'
import { FutureRowError, ProtectionError, type Row } from '../types'
import {
  assertUnlocked,
  canClaimWallet,
  isOwnDomain,
  ownsWallet,
} from './access'

/**
 * Throw a FutureRowError if `grantedAt` is too far ahead of the server's clock
 *
 * `grantedAt` orders grants. A grant dated far ahead would make every later grant look older, and leave the wallet unreadable. Clients check it too, because a malicious server wouldn't (docs/security-whitepaper.md, Section 8.1)
 */
function assertDatedNow(row: Row) {
  const grantedAt = row.grantedAt
  if (
    grantedAt instanceof Date &&
    grantedAt.valueOf() > Date.now() + MAX_CLOCK_SKEW
  ) {
    throw new FutureRowError(
      `Grant ${row.id} is dated too far ahead of the server's clock`,
    )
  }
}

/**
 * Force write access on an owner's own grant, so an owner can never lock themselves out of their wallet
 */
function pinOwnerAccess<
  T extends { userId: string; grantedBy: string; accessLevel: string },
>(grant: T): T {
  return grant.userId === grant.grantedBy
    ? { ...grant, accessLevel: 'write' }
    : grant
}

/**
 * Grants the user holds, whoever issued them. The domain is the grantee, so a change to their access reaches them live
 *
 * The only grant a user can create here is one to themselves on a wallet nobody holds yet. That is how a wallet is created. On a grant issued by someone else, the user can only drop it, and a dropped grant can't be restored (docs/security-whitepaper.md, Section 8.2). A grant the user issued themselves is rewritten like on `wallet_grants_issued`, such as when a rotation rewraps their domain key
 */
export const heldWalletGrantsSync = defineSyncTable({
  name: 'wallet_grants_held',
  table: walletGrants,
  columns: {
    id: walletGrants.id,
    opTime: walletGrants.opTime,
    deleted: walletGrants.deleted,
    syncedAt: walletGrants.syncedAt,
    domain: walletGrants.userId,
  },
  canAccess: isOwnDomain,
  // dropping a grant is allowed whatever its access level
  canWrite: isOwnDomain,
  protect: eachRow(async (domainId, row, oldRow, caller, executor) => {
    if (oldRow) {
      // dropping a grant means leaving the wallet. that needs no write access, and a rotation lock doesn't stop it
      if (row.deleted === true && !oldRow.deleted) {
        return { ...oldRow, opTime: row.opTime, deleted: true }
      }
      // any other change to someone else's grant is ignored, including restoring a revoked grant
      // the stored opTime is unchanged, so the upsert does nothing
      if (oldRow.grantedBy !== domainId) {
        return oldRow
      }
      assertDatedNow(row)
      // your own grant always lets you write, so only a rotation lock held by another session stops you rewriting it
      await assertUnlocked(caller, oldRow.walletId, executor)
      return pinOwnerAccess({
        ...row,
        walletId: oldRow.walletId,
        userId: domainId,
        grantedBy: domainId,
      })
    }

    assertDatedNow(row)
    // a new grant is only allowed on a wallet nobody claimed yet
    if (!(await canClaimWallet(row.walletId, executor))) {
      throw new ProtectionError(
        'Tried to grant yourself access to an already claimed wallet',
      )
    }

    // a claim is always to yourself, issued by yourself
    return pinOwnerAccess({
      ...row,
      userId: domainId,
      grantedBy: domainId,
    })
  }),
})

/**
 * Grants the user issued, including the one they gave themselves when claiming a wallet. The domain is the grantor. Sharing a wallet, unsharing it and rotating its key are all writes here
 *
 * Every write requires owning the wallet of the grant, because only the owner issues grants (docs/security-whitepaper.md, Section 8.2). So a wallet must be claimed before it can be shared. Dropping a grant the user issued is the exception
 */
export const issuedWalletGrantsSync = defineSyncTable({
  name: 'wallet_grants_issued',
  table: walletGrants,
  columns: {
    id: walletGrants.id,
    opTime: walletGrants.opTime,
    deleted: walletGrants.deleted,
    syncedAt: walletGrants.syncedAt,
    domain: walletGrants.grantedBy,
  },
  canAccess: isOwnDomain,
  canWrite: isOwnDomain,
  protect: eachRow(async (domainId, row, oldRow, caller, executor) => {
    // dropping needs no ownership check. an owner leaving a wallet drops their own grant first, so they no longer own it when dropping the others
    if (oldRow && row.deleted) {
      return {
        ...oldRow,
        opTime: row.opTime,
        deleted: true,
      }
    }

    assertDatedNow(row)
    // a rewrite can't move a grant to another wallet or another grantee
    const walletId = oldRow?.walletId ?? row.walletId
    const userId = oldRow?.userId ?? row.userId
    if (!(await ownsWallet(caller.userId, walletId, executor))) {
      throw new ProtectionError(
        'Tried to issue a grant on a wallet you do not own',
      )
    }
    await assertUnlocked(caller, walletId, executor)

    return pinOwnerAccess({
      ...row,
      walletId,
      userId,
      grantedBy: domainId,
    })
  }),
})
