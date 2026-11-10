import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'

/**
 * Register accounts and fetch salts
 */
export default new Service('users', {
  middlewares: [apiHeadersMiddleware],
})
