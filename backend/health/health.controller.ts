import { api } from 'encore.dev/api'
// the build bundles it, since the image doesn't hold the root package.json
import app from '../../package.json' with { type: 'json' }
import { openBetaEnd } from '../users/openBeta'

interface Health {
  /**
   * Version of the app the server runs, from the root package.json
   */
  version: string
  /**
   * When the open beta ends. Null outside the open beta. Public, so the app shows the beta's support button before anyone logs in
   */
  openBetaEnd: Date | null
  /**
   * The server's clock, so a debug report shows how far the device's clock is off
   */
  now: Date
}

/**
 * Answer 200 once the server serves requests, with the version it runs and the open beta's end. Encore serves nothing until every module has loaded, and database.ts migrates while it loads
 *
 * We don't query Postgres. A database outage must not take the container out of the proxy, because the app keeps working offline
 */
export const check = api(
  { expose: true, method: 'GET', path: '/api/health' },
  async (): Promise<Health> => ({
    version: app.version,
    openBetaEnd: openBetaEnd(),
    now: new Date(),
  }),
)
