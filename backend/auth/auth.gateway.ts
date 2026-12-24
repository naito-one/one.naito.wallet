import { APIError, Gateway, Header } from 'encore.dev/api'
import { authHandler } from 'encore.dev/auth'
import { findApiKey } from '../apiKeys/apiKeys.service'
import { findSession } from '../sessions/sessions.service'
import { countFailure, recordActive } from '../stats/stats.service'

interface AuthParams {
  authorization: Header<'Authorization'>
}

interface AuthData {
  userID: string
  /**
   * For an API key, the key's id
   */
  sessionId: string
  /**
   * Set when the token is an API key's K_API rather than a session token (docs/security-whitepaper.md, Section 8.4). `apiKeysMiddleware` refuses it on every endpoint not tagged `sdk`
   */
  apiKeyId: string | null
}

/**
 * Refuse the request's token, and count it as a failure of the token
 *
 * Encore doesn't tell an auth handler which endpoint was called, so the refusal isn't counted as a request to it. Its source is named like an endpoint, so the alerts treat it as a refused request rather than a failure outside one
 */
function refuse(message: string): APIError {
  countFailure('auth.token', 401)
  return APIError.unauthenticated(message)
}

const handleAuth = authHandler<AuthParams, AuthData>(
  async ({ authorization }) => {
    const token = authorization.match(/^Bearer (.+)$/)?.[1]
    if (!token) {
      throw refuse('expected a bearer token')
    }

    const session = await findSession(token)
    if (session) {
      recordActive(session.id, session.userId)
      return {
        userID: session.userId,
        sessionId: session.id,
        apiKeyId: null,
      }
    }
    const key = await findApiKey(token)
    if (key) {
      recordActive(key.id, key.userId)
      return { userID: key.userId, sessionId: key.id, apiKeyId: key.id }
    }
    throw refuse('invalid or expired session')
  },
)

export const authGateway = new Gateway({
  authHandler: handleAuth,
})
