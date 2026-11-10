import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import './renewals.timer'

/**
 * Payments: deposits a user announces, the PostFinance webhook that credits them, the scheduler that charges the renewals of card deposits, and the admin routes that credit IBAN and cash deposits by hand (docs/security-whitepaper.md, Section 9)
 */
export default new Service('deposits', {
  middlewares: [apiHeadersMiddleware],
})
