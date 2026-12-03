import { defineSyncDomainType } from '../registry'
import {
  canAccessWallet,
  canWriteWallet,
  isOwnDomain,
  refuseLostRotations,
  walletOwner,
} from './access'

/**
 * The domain of a user, keyed by their user id. Carries the wallets they hold and the grants and known users that tell them how to open them
 */
export const userDomain = defineSyncDomainType({
  name: 'user',
  canAccess: isOwnDomain,
  // a write to one of the user's wallets checks the access to that wallet in `protect`
  canWrite: isOwnDomain,
  owner: async (userId) => userId,
  // on the user's stream only a wallet row is sealed under a wallet's key, so the row's id is the wallet's
  refuse: refuseLostRotations((_, id) => id),
})

/**
 * The domain of a wallet, keyed by its id. Carries the contents of the wallet
 */
export const walletDomain = defineSyncDomainType({
  name: 'wallet',
  canAccess: canAccessWallet,
  canWrite: canWriteWallet,
  owner: walletOwner,
  refuse: refuseLostRotations((walletId) => walletId),
})
