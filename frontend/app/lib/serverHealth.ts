import type { health } from './client'
import getRequestClient from './getRequestClient'

let answer: Promise<health.Health> | undefined

/**
 * Get the server's answer to `GET /api/health`, asked once per start of the app. The server counts each call as a start, so call this instead of `health.check`
 */
export function serverHealth(): Promise<health.Health> {
  answer ??= getRequestClient().health.check()
  return answer
}
