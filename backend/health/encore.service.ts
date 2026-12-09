import { Service } from 'encore.dev/service'
import '../lib/crashes'
import { apiHeadersMiddleware } from '../lib/headers'

// only the server loads a service declaration, never the tests. their runner reports uncaught errors itself

/**
 * Tells a container platform when the server is ready. Coolify waits for it before a rolling update switches traffic to the new container
 */
export default new Service('health', { middlewares: [apiHeadersMiddleware] })
