import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'

/**
 * Register accounts and fetch salts
 */
export default new Service('users', {
  middlewares: [statsMiddleware, apiHeadersMiddleware],
})
