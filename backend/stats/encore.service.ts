import { Service } from 'encore.dev/service'
import { apiHeadersMiddleware } from '../lib/headers'
import './stats.timer'

/**
 * Totals for the Grafana dashboards, such as the requests per hour and status, and the activity of each account over the last 15 minutes. The other services count their requests through `statsMiddleware`. This one doesn't, so Grafana's polling isn't counted
 */
export default new Service('stats', {
  middlewares: [apiHeadersMiddleware],
})
