import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from './apiKeys.middleware'

/**
 * API keys, which give a program access to some of a user's wallets under a secret of its own (docs/security-whitepaper.md, Section 8.4): creating, listing and deleting them, and the wallets a key reaches
 */
export default new Service('apiKeys', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
