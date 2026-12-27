import { currentRequest } from 'encore.dev'
import { api } from 'encore.dev/api'
// the build bundles it, since the image doesn't hold the root package.json
import app from '../../package.json' with { type: 'json' }
import type { StartSource } from '../db/schema'
import { recordStart } from '../stats/stats.service'
import { fromNativeApp, openBetaEnd } from '../users/openBeta'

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
 * Get what started the app and sent the current request. Undefined for what polls the server, such as Coolify or Grafana
 */
function startSource(): StartSource | undefined {
  // checked first, since most native apps send the browsers' header too. The web view of an iPhone older than iOS 16.4 doesn't
  if (fromNativeApp()) {
    return 'native'
  }
  const request = currentRequest()
  // browsers add this header to every request
  return request?.type === 'api-call' &&
    request.headers['sec-fetch-mode'] !== undefined
    ? 'browser'
    : undefined
}

/**
 * Answer 200 once the server serves requests, with the version it runs and the open beta's end. Encore serves nothing until every module has loaded, and database.ts migrates while it loads
 *
 * The app calls it once per start, so we count those calls as starts
 *
 * We don't query Postgres. A database outage must not take the container out of the proxy, because the app keeps working offline
 */
export const check = api(
  { expose: true, method: 'GET', path: '/api/health' },
  async (): Promise<Health> => {
    const source = startSource()
    if (source) {
      recordStart(source)
    }
    return {
      version: app.version,
      openBetaEnd: openBetaEnd(),
      now: new Date(),
    }
  },
)
