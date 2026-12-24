import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import { statsMiddleware } from '../stats/stats.middleware'
import { apiKeysMiddleware } from '../apiKeys/apiKeys.middleware'
import './renewals.timer'

/**
 * Payments: deposits a user announces, the Payrexx and BTCPay webhooks that credit them, the scheduler that charges the renewals of card and TWINT deposits and settles the Bitcoin invoices whose webhook never came, and the admin routes that credit IBAN and cash deposits by hand (docs/security-whitepaper.md, Section 9)
 */
export default new Service('deposits', {
  middlewares: [statsMiddleware, apiHeadersMiddleware, apiKeysMiddleware],
})
