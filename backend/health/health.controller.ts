import { api } from 'encore.dev/api'

/**
 * Answer 200 once the server serves requests. Encore serves nothing until every module has loaded, and database.ts migrates while it loads
 *
 * We don't query Postgres. A database outage must not take the container out of the proxy, because the app keeps working offline
 */
export const check = api(
  { expose: true, method: 'GET', path: '/api/health' },
  async (): Promise<void> => {},
)
