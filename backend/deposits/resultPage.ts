import { appMeta } from 'encore.dev'

/**
 * Path of the subscription page a payment provider sends the payer back to, followed by `success` or `failed` from PostFinance, or `btcpay`
 */
// a deployed backend redirects `/subscription` to `/subscription/` and drops the query, so we keep the trailing slash
export const RESULT_PAGE = '/subscription/?payment='

/**
 * Get the origin serving the frontend's pages
 */
export function frontendOrigin(): string {
  // under `encore run`, the frontend runs on the Nuxt dev server
  // we can't check the cloud, because a self-hosted deployment is "local" too
  if (appMeta().environment.name === 'local') {
    return 'http://localhost:3000'
  }
  // a deployed backend serves the frontend itself, so its pages share the API's base URL
  return appMeta().apiBaseUrl
}
