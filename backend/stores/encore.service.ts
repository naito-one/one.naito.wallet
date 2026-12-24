import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'
import './cancellations.timer'

/**
 * Subscriptions bought in the Google Play and App Store builds: the account token a purchase carries, the claim that counts a subscription towards its account's paid time, and the stores' notifications of renewals, cancellations and refunds (docs/security-whitepaper.md, Section 9)
 */
export default new Service('stores', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
