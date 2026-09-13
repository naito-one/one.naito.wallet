import { api, APIError } from 'encore.dev/api'
import { createSession, IssuedSession } from '../sessions/sessions.service'
import {
  createUser,
  findKeyDerivation,
  NewUser,
  SALT_LENGTH,
} from './users.service'

interface SaltParams {
  username: string
}

interface SaltResponse {
  /**
   * As base64
   */
  salt: string
  /**
   * The account's `KDF_KGenE_KGenS` (docs/security-whitepaper.md, Section 4)
   */
  cipherSuite: string
}

/**
 * Register a new account and log it in
 */
export const signup = api(
  { expose: true, method: 'POST', path: '/api/users' },
  async (params: NewUser): Promise<IssuedSession> => {
    if (Buffer.from(params.salt, 'base64').length !== SALT_LENGTH) {
      throw APIError.invalidArgument(`salt must be ${SALT_LENGTH} bytes`)
    }

    const userId = await createUser(params)
    if (!userId) {
      throw APIError.alreadyExists('username is taken')
    }
    return createSession(userId)
  },
)

/**
 * The salt and cipher suite to derive the authentication key with before logging in (docs/security-whitepaper.md, Section 5.3)
 *
 * Answers for any username, so it cannot be used to tell which ones exist
 */
export const getSalt = api(
  { expose: true, method: 'GET', path: '/api/users/:username/salt' },
  async ({ username }: SaltParams): Promise<SaltResponse> => {
    return findKeyDerivation(username)
  },
)
