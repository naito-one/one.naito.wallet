import { APIError, Gateway, Header } from 'encore.dev/api'
import { authHandler } from 'encore.dev/auth'
import { findSession } from '../sessions/sessions.service'
import { countFailure, recordActive } from '../stats/stats.service'

interface AuthParams {
  authorization: Header<'Authorization'>
}

interface AuthData {
  userID: string
  sessionId: string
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
    if (!session) {
      throw refuse('invalid or expired session')
    }

    recordActive(session.id, session.userId)
    return { userID: session.userId, sessionId: session.id }
  },
)

export const authGateway = new Gateway({
  authHandler: handleAuth,
})
