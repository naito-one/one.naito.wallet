import { APIError, Gateway, Header } from 'encore.dev/api'
import { authHandler } from 'encore.dev/auth'
import { findSession } from '../sessions/sessions.service'

interface AuthParams {
  authorization: Header<'Authorization'>
}

interface AuthData {
  userID: string
  sessionId: string
}

const handleAuth = authHandler<AuthParams, AuthData>(
  async ({ authorization }) => {
    const token = authorization.match(/^Bearer (.+)$/)?.[1]
    if (!token) {
      throw APIError.unauthenticated('expected a bearer token')
    }

    const session = await findSession(token)
    if (!session) {
      throw APIError.unauthenticated('invalid or expired session')
    }

    return { userID: session.userId, sessionId: session.id }
  },
)

export const authGateway = new Gateway({
  authHandler: handleAuth,
})
