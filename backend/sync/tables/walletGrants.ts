import { walletGrants } from '../../db/schema'
import { MAX_CLOCK_SKEW } from '../../lib/shared'
import { defineSyncTable } from '../registry'
import { FutureRowError, ProtectionError, type Row } from '../types'
import {
  assertUnlocked,
  canClaimWallet,
  isOwnDomain,
  ownsWallet,
} from './access'

/**
 * A grant's `grantedAt` orders it against the grant a holder's key came from, so one dated far ahead would make every grant issued after it look older and leave the wallet unreadable. A client refuses such a grant on its own clock too, since a malicious server wouldn't run this check (docs/security-whitepaper.md, Section 8.1)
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
 * An owner's own grant always lets them write, so an owner can never lock themselves out of managing their wallet
 */
function pinOwnerAccess<
  T extends { userId: string; grantedBy: string; accessLevel: string },
>(grant: T): T {
  return grant.userId === grant.grantedBy
    ? { ...grant, accessLevel: 'write' }
    : grant
}

/**
 * Grants you hold, whoever issued them: your own wallets and the ones shared with you alike. The domain is the grantee, so a change to what you can access reaches you live
 *
 * The only grant you can create here is one to yourself on a wallet nobody holds yet, which is how creating a wallet works. The only change you can make to a grant someone else issued is dropping it, and one already dropped can't be restored (docs/security-whitepaper.md, Section 8.2). A grant you issued yourself is rewritten here like on `wallet_grants_issued`, such as when a rotation rewraps your own domain key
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
  async protect(domainId, row, oldRow, caller, executor) {
    if (oldRow) {
      // dropping a grant is leaving the wallet, which needs no write access and isn't stopped by a rotation lock
      if (row.deleted === true && !oldRow.deleted) {
        return { ...oldRow, opTime: row.opTime, deleted: true }
      }
      // anything else, restoring a revoked grant included, leaves someone else's grant as it is stored. its unchanged opTime makes the upsert a no-op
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
    // if creating, can only if claimable
    if (!(await canClaimWallet(row.walletId, executor))) {
      throw new ProtectionError(
        'Tried to grant yourself access to an already claimed wallet',
      )
    }

    // can only claim for yourself, by yourself
    return pinOwnerAccess({
      ...row,
      userId: domainId,
      grantedBy: domainId,
    })
  },
})

/**
 * Grants you issued, the one you gave yourself when claiming a wallet included. The domain is the grantor: sharing a wallet, unsharing it and rotating its key are all writes here
 *
 * Every write needs you to own the wallet it names, since only its owner issues grants on it (docs/security-whitepaper.md, Section 8.2). A wallet therefore has to be claimed before it can be shared. Dropping a grant you issued is the exception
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
  async protect(domainId, row, oldRow, caller, executor) {
    // an owner leaving a wallet drops their own grant before the ones they issued to others, and has no write access left by then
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
  },
})
