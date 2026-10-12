import Client, { Local } from './client'

/**
 * Get the Encore request client. Uses the local backend for a local build, otherwise the origin serving the app
 */
const getRequestClient = () => {
  const isLocal =
    location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  const env = isLocal ? Local : window.location.origin

  return new Client(env)
}

export default getRequestClient
