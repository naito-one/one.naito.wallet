import { walletGrants } from '../../db/schema'
import { MAX_CLOCK_SKEW } from '../../lib/shared'
import { defineSyncTable, eachRow } from '../registry'
import { userDomain } from './domains'
import { FutureRowError, ProtectionError, type Row } from '../types'
import { assertUnlocked, canClaimWallet, ownsWallet } from './access'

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
 * Throw a ProtectionError if an owner's own grant doesn't give write access, so an owner can never lock themselves out of their wallet
 */
function assertOwnerAccess(grant: Row) {
  if (grant.userId === grant.grantedBy && grant.accessLevel !== 'write') {
    throw new ProtectionError(
      'Tried to give yourself less than write access to your wallet',
    )
  }
}

/**
 * Throw a ProtectionError if a rewrite moves a grant to another wallet, grantee or issuer
 */
function assertSameGrant(row: Row, oldRow: Row) {
  if (
    row.walletId !== oldRow.walletId ||
    row.userId !== oldRow.userId ||
    row.grantedBy !== oldRow.grantedBy
  ) {
    throw new ProtectionError('Tried to move a grant to another wallet or user')
  }
}

/**
 * Get `grant` marked deleted at `opTime`, without its key material, so the server never holds a key the user revoked
 */
function dropped(grant: Row, opTime: unknown): Row {
  return {
    ...grant,
    opTime,
    deleted: true,
    cipher: '',
    encDomainKey: '',
    signature: '',
  }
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
  domainType: userDomain,
  protect: eachRow(async (domainId, row, oldRow, caller, executor) => {
    if (oldRow) {
      // dropping a grant means leaving the wallet. that needs no write access, and a rotation lock doesn't stop it
      // we keep the stored value of the other columns. It may be newer than the client's, such as after the issuer revoked the grant
      if (row.deleted === true) {
        return dropped(oldRow, row.opTime)
      }
      // restoring a grant the issuer revoked is refused here too
      if (oldRow.grantedBy !== domainId) {
        throw new ProtectionError(
          'Tried to change a grant someone else issued you',
        )
      }
      assertSameGrant(row, oldRow)
      assertDatedNow(row)
      assertOwnerAccess(row)
      // your own grant always lets you write, so only a rotation lock held by another session stops you rewriting it
      await assertUnlocked(caller, oldRow.walletId, executor)
      return row
    }

    // a claim is always to yourself, issued by yourself
    if (row.userId !== domainId || row.grantedBy !== domainId) {
      throw new ProtectionError('Tried to claim a wallet for someone else')
    }
    assertDatedNow(row)
    assertOwnerAccess(row)
    // a new grant is only allowed on a wallet nobody claimed yet
    if (!(await canClaimWallet(row.walletId, executor))) {
      throw new ProtectionError(
        'Tried to grant yourself access to an already claimed wallet',
      )
    }
    return row.deleted ? dropped(row, row.opTime) : row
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
  domainType: userDomain,
  protect: eachRow(async (domainId, row, oldRow, caller, executor) => {
    // dropping needs no ownership check. an owner leaving a wallet drops their own grant first, so they no longer own it when dropping the others
    if (oldRow && row.deleted) {
      return dropped(oldRow, row.opTime)
    }

    if (oldRow) {
      assertSameGrant(row, oldRow)
    } else if (row.grantedBy !== domainId) {
      throw new ProtectionError("Tried to issue a grant in someone else's name")
    }
    assertDatedNow(row)
    assertOwnerAccess(row)
    if (!(await ownsWallet(caller.userId, row.walletId, executor))) {
      throw new ProtectionError(
        'Tried to issue a grant on a wallet you do not own',
      )
    }
    await assertUnlocked(caller, row.walletId, executor)
    // a grant can arrive deleted, such as one revoked before it was ever uploaded
    return row.deleted ? dropped(row, row.opTime) : row
  }),
})
