import { and, eq, not, or } from 'drizzle-orm'
import { wallets, walletGrants } from '../../db/schema'
import { defineSyncTable, eachRow } from '../registry'
import { userDomain } from './domains'
import { ProtectionError } from '../types'
import { canWriteWallet, ownsWallet, walletExists } from './access'

/**
 * The domain is the user id of a grant on the wallet, so a user syncs the wallets they hold a grant on
 */
export const walletsSync = defineSyncTable({
  name: 'wallets',
  table: wallets,
  columns: {
    id: wallets.id,
    opTime: wallets.opTime,
    deleted: wallets.deleted,
    syncedAt: wallets.syncedAt,
    domain: walletGrants.userId,
  },
  domainType: userDomain,
  joinDomain(query) {
    return query.innerJoin(walletGrants, eq(walletGrants.walletId, wallets.id))
  },
  visible: and(
    not(walletGrants.deleted),
    // only the owner sees that the wallet is deleted. other holders see it as revoked access, so they can still choose to keep their copy
    or(not(wallets.deleted), eq(walletGrants.grantedBy, walletGrants.userId)),
  ),
  protect: eachRow(async (domainId, row, oldRow, caller, executor) => {
    // only the server sets `rotationLease`. the `replace_wallet_if_newer` trigger restores it on update, and this line covers inserts
    row.rotationLease = oldRow?.rotationLease ?? null
    // the owner deleting the wallet means leaving it, and a rotation lock doesn't stop that (docs/security-whitepaper.md, Section 8.3)
    if (row.deleted && (await ownsWallet(caller.userId, row.id, executor))) {
      return row
    }
    // a wallet reaches its domain through wallet_grants, so it has no column to protect
    // a wallet that isn't stored yet is being created, and its claim is uploaded right after it
    // once stored, only its claim makes it writable, so nobody else can overwrite it before that
    // `oldRow` can't tell us if the wallet is stored, because the stream reaches a wallet through its grants and an unclaimed wallet has none
    const [canWrite, exists] = await Promise.all([
      canWriteWallet(caller, row.id, executor),
      walletExists(row.id, executor),
    ])
    if (!canWrite && exists) {
      throw new ProtectionError('Tried to write to a wallet you can only read')
    }
    return row
  }),
})
