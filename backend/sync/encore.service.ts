import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'

/**
 * Realtime synchronisation of every registered table between Postgres and connected clients, over one WebSocket per table and domain
 */
export default new Service('sync', {
  middlewares: [apiHeadersMiddleware],
})
