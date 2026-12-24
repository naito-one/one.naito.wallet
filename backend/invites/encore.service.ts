import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'

/**
 * Invite links, which let someone sign up while the server's registration is closed
 *
 * The admin interface creates them. An invite works once, may force the username it signs up, and expires after 14 days
 */
export default new Service('invites', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
