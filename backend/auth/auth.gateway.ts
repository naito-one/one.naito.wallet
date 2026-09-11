import { APIError, Gateway, Header } from 'encore.dev/api'
import { authHandler } from 'encore.dev/auth'
import { db } from '../db/database'

import log from 'encore.dev/log'
import { users } from '../db/schema'
import { UserDto } from '../users/user.interface'
import { eq } from 'drizzle-orm'

interface AuthParams {
  authorization: Header<'Authorization'>
}

interface AuthData {
  userID: string
  user: UserDto
}

/**
 * Set context information about the logged-in user on the request, or reject the request if not authenticated
 */
const handleAuth = authHandler<AuthParams, AuthData>(async (params) => {
  const username = params.authorization.replace('Bearer ', '')

  if (!username) {
    throw APIError.unauthenticated('no username provided')
  }

  try {
    // narrowed so a user's key material isn't propagated with the auth data of every request
    const result = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.username, username))

    // FIXME: for this test version, you are authenticated as long as you provided an existing username
    if (result.length === 0) {
      throw APIError.unauthenticated('invalid username')
    }

    return {
      userID: result[0].id,
      user: result[0],
    }
  } catch (e) {
    log.error(e)
    throw APIError.unauthenticated('invalid username', e as Error)
  }
})

export const authGateway = new Gateway({
  authHandler: handleAuth,
})
