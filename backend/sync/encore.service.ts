import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'

/**
 * Realtime synchronisation of every registered table between Postgres and connected clients, over one WebSocket per table and domain
 */
export default new Service('sync', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
