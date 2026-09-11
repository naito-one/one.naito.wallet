import { Service } from 'encore.dev/service'

/**
 * Wallets fetched outside the sync engine, for a wallet a new grant brings into reach, which its stream cannot push
 */
export default new Service('wallets')
