import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'

/**
 * Tells a container platform when the server is ready. Coolify waits for it before a rolling update switches traffic to the new container
 */
export default new Service('health', { middlewares: [apiHeadersMiddleware] })
