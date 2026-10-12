import { Service } from 'encore.dev/service'

/**
 * Wallet endpoints outside the sync engine: fetching wallets the stream can't push, and the rotation lock
 */
export default new Service('wallets')
