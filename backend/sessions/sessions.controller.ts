import { api, APIError } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { Duration } from 'luxon'
import { translated } from '../lib/errors'
import { rateLimiter } from '../users/rateLimit'
import { authenticateUser } from '../users/users.service'
import { createSession, deleteSession, IssuedSession } from './sessions.service'

interface LoginParams {
  username: string
  authKey: string // AK, base64 (docs/security-whitepaper.md, Section 5.3)
}

// per client address. Generous, since many people can share one IPv4 address behind their carrier's NAT
const loginLimit = rateLimiter(
  'login',
  60,
  Duration.fromObject({ minutes: 10 }).toMillis(),
)

/**
 * Log in with the authentication key. The client derives it from the password and the salt returned by `GET /api/users/:username/salt`
 */
export const login = api(
  { expose: true, method: 'POST', path: '/api/sessions' },
  async ({ username, authKey }: LoginParams): Promise<IssuedSession> => {
    loginLimit.check()
    const userId = await authenticateUser(username, authKey)
    if (!userId) {
      throw translated(
        APIError.unauthenticated('invalid username or authentication key'),
        'wrongCredentials',
      )
    }
    return createSession(userId)
  },
)

/**
 * End the session the request was made with
 */
export const logout = api(
  { expose: true, auth: true, method: 'DELETE', path: '/api/sessions/current' },
  async (): Promise<void> => {
    // auth: true guarantees auth data
    await deleteSession(getAuthData()!.sessionId)
  },
)

interface CurrentSession {
  userId: string
}

/**
 * Get the session the request was made with. Fails as unauthenticated once that session has ended
 *
 * The client uses it to check if an unopened session still exists, such as after the password was changed from another session
 */
export const getCurrentSession = api(
  { expose: true, auth: true, method: 'GET', path: '/api/sessions/current' },
  async (): Promise<CurrentSession> => {
    // auth: true guarantees auth data
    return { userId: getAuthData()!.userID }
  },
)
