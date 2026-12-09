import { api } from 'encore.dev/api'
import { AdminParams, checkAdmin } from '../lib/admin'
import { AccountActivity, findActivity } from './stats.service'

interface ActivityResponse {
  accounts: AccountActivity[]
}

/**
 * Get the accounts that made the most requests over the last 15 minutes, for the abuse dashboard in Grafana
 */
export const activity = api(
  { expose: true, method: 'GET', path: '/api/stats/activity' },
  async ({ adminToken }: AdminParams): Promise<ActivityResponse> => {
    checkAdmin(adminToken)
    return { accounts: await findActivity() }
  },
)
