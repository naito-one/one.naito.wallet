import Client, { Local } from './client'
import { NetworkError } from './errors'
import { appOrigin } from './origins'

/**
 * `fetch`, failing with a `NetworkError` when the server can't be reached
 */
export async function requestFetch(
  ...[input, init]: Parameters<typeof fetch>
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch (err) {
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
