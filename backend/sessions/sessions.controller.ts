import { api, APIError } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { authenticateUser } from '../users/users.service'
import { createSession, deleteSession, IssuedSession } from './sessions.service'

interface LoginParams {
  username: string
  authKey: string // AK, base64 (docs/security-whitepaper.md, Section 5.3)
}

/**
 * Log in with the authentication key derived from the password and the salt `GET /api/users/:username/salt` returned
 */
export const login = api(
  { expose: true, method: 'POST', path: '/api/sessions' },
  async ({ username, authKey }: LoginParams): Promise<IssuedSession> => {
    const userId = await authenticateUser(username, authKey)
    if (!userId) {
      throw APIError.unauthenticated('invalid username or authentication key')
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
