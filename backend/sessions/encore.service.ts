import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'

/**
 * Logging in and out with session tokens. A client sends its token as `Authorization: Bearer <token>`
 *
 * We only store the hash of a token. A token expires when it goes unused for too long
 */
export default new Service('sessions', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
