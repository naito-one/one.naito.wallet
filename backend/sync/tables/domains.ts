import { defineSyncDomainType } from '../registry'
import { canAccessWallet, canWriteWallet, isOwnDomain } from './access'

/**
 * The domain of a user, keyed by their user id. Carries the wallets they hold and the grants and known users that tell them how to open them
 */
export const userDomain = defineSyncDomainType({
  name: 'user',
  canAccess: isOwnDomain,
  // a write to one of the user's wallets checks the access to that wallet in `protect`
  canWrite: isOwnDomain,
})

/**
 * The domain of a wallet, keyed by its id. Carries the contents of the wallet
 */
export const walletDomain = defineSyncDomainType({
  name: 'wallet',
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
})
