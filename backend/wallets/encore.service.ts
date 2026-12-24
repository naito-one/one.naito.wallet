import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'

/**
 * Wallet endpoints outside the sync engine: fetching wallets the stream can't push, and the rotation lock
 */
export default new Service('wallets', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
