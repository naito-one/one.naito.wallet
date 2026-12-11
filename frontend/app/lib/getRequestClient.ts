import Client, { Local } from './client'
import { recordRequest } from './debugLog'
import { NetworkError } from './errors'
import { appOrigin } from './origins'

/**
 * `fetch`, failing with a `NetworkError` when the server can't be reached. Each request goes in the debug log
 */
export async function requestFetch(
  ...[input, init]: Parameters<typeof fetch>
): Promise<Response> {
  const method = init?.method ?? 'GET'
  const url = input instanceof Request ? input.url : String(input)
  const started = performance.now()
  try {
    const response = await fetch(input, init)
    recordRequest(method, url, response.status, started)
    return response
  } catch (err) {
    recordRequest(method, url, null, started)
    throw new NetworkError(err)
  }
}

/**
 * Get the Encore request client. Uses the local backend for a local build, otherwise the origin serving the app
 */
const getRequestClient = () =>
  new Client(import.meta.appEnv === 'local' ? Local : appOrigin(), {
    fetcher: requestFetch,
  })

export default getRequestClient
