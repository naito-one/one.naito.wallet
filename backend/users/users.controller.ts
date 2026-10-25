import { api, APIError, ErrCode } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest, translated } from '../lib/errors'
import { SALT_LENGTH } from '../lib/shared'
import { createSession, IssuedSession } from '../sessions/sessions.service'
import { toSyncError } from '../sync/engine'
import { Row } from '../sync/types'
import {
  AccountKeys,
  createUser,
  findKeyDerivation,
  findPublishedKeys,
  getUniqueRandomUsername,
  NewUser,
  PublishedKeys,
  replaceKeys as replaceAccountKeys,
  StaleRowError,
} from './users.service'

interface SaltParams {
  username: string
}

interface SaltResponse {
  /**
   * Salt of the account, as base64
   */
  salt: string
  /**
   * Account suite as `PBKDF_KDF_KGenE_KGenS` (docs/security-whitepaper.md, Section 4)
   */
  cipherSuite: string
}

interface GeneratedUsername {
  username: string
}

interface PublishedKeysParams {
  id: string
}

interface ReplaceKeysParams {
  /**
   * The current `authKey` as base64. A session token alone isn't enough to change the password
   */
  authKey: string
  /**
   * The new keys
   */
  keys: AccountKeys
  /**
   * Every grant the user issued, signed again with `keys`. Same shape as `wallet_grants_issued` rows
   */
  grants: Row[]
  /**
   * Every known user of the user, sealed again with `keys`. Same shape as `known_users` rows
   */
  knownUsers: Row[]
}

function checkSalt(salt: string) {
  if (Buffer.from(salt, 'base64').length !== SALT_LENGTH) {
    throw APIError.invalidArgument(`salt must be ${SALT_LENGTH} bytes`)
  }
}

/**
 * Register a new account and log it in
 */
export const signup = api(
  { expose: true, method: 'POST', path: '/api/users' },
  async (params: NewUser): Promise<IssuedSession> => {
    checkSalt(params.salt)

    const userId = await createUser(params)
    if (!userId) {
      throw translated(
        APIError.alreadyExists('username is taken'),
        'usernameTaken',
      )
    }
    return createSession(userId)
  },
)

/**
 * Get the salt and cipher suite a client needs to derive `authKey` before logging in (docs/security-whitepaper.md, Section 5.3)
 */
export const getKeyDerivation = api(
  { expose: true, method: 'GET', path: '/api/users/:username/salt' },
  async ({ username }: SaltParams): Promise<SaltResponse> => {
    const derivation = await findKeyDerivation(username)
    if (!derivation) {
      // only the login form asks for a salt, so a missing user means wrong credentials
      throw translated(APIError.notFound('user not found'), 'wrongCredentials')
    }
    return derivation
  },
)

/**
 * Get the public keys of a user (docs/security-whitepaper.md, Section 7.1)
 *
 * Clients can't trust them until they are verified with a greeting link or a known user
 */
export const getPublishedKeys = api(
  { expose: true, method: 'GET', path: '/api/users/:id/keys' },
  async ({ id }: PublishedKeysParams): Promise<PublishedKeys> => {
    const keys = await orBadRequest(findPublishedKeys(id))
    if (!keys) {
      throw translated(APIError.notFound('user not found'), 'userNotFound')
    }
    return keys
  },
)

/**
 * Change the password by replacing every key of the account (docs/security-whitepaper.md, Section 5.4)
 *
 * The grants and known users signed or sealed with the old keys are replaced too. Every other session is logged out
 */
export const replaceKeys = api(
  { expose: true, auth: true, method: 'PUT', path: '/api/users/current/keys' },
  async ({
    authKey,
    keys,
    grants,
    knownUsers,
  }: ReplaceKeysParams): Promise<void> => {
    checkSalt(keys.salt)
    // auth: true guarantees auth data
    const { userID, sessionId } = getAuthData()!

    let replaced: boolean
    try {
      replaced = await replaceAccountKeys(
        { userId: userID, sessionId },
        authKey,
        keys,
        grants,
        knownUsers,
      )
    } catch (err) {
      if (err instanceof StaleRowError) {
        throw APIError.aborted(err.message)
      }
      const { code, message } = toSyncError(err)
      throw code === 'internal' ? err : new APIError(code as ErrCode, message)
    }
    if (!replaced) {
      throw APIError.unauthenticated('invalid authentication key')
    }
  },
)

/**
 * Get a random free username to register with. Users don't choose their own (docs/security-whitepaper.md, Section 5.6)
 */
export const generateUsername = api(
  { expose: true, method: 'GET', path: '/api/users/username' },
  async (): Promise<GeneratedUsername> => ({
    username: await getUniqueRandomUsername(),
  }),
)
