import { api, APIError, ErrCode } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest } from '../lib/errors'
import {
  createSession,
  deleteOtherSessions,
  IssuedSession,
} from '../sessions/sessions.service'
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
  SALT_LENGTH,
  StaleRowError,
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

interface GeneratedUsername {
  username: string
}

interface PublishedKeysParams {
  id: string
}

interface ReplaceKeysParams {
  /**
   * The current AK, base64, so a session token alone can't replace what logs the account in
   */
  authKey: string
  /**
   * The new keys
   */
  keys: AccountKeys
  /**
   * Every grant the account issued, rewritten under `keys`, as `wallet_grants_issued` accepts them
   */
  grants: Row[]
  /**
   * The account's known-users list, sealed under `keys`, as `known_users` accepts it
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
      throw APIError.alreadyExists('username is taken')
    }
    return createSession(userId)
  },
)

/**
 * The salt and cipher suite to derive the authentication key with before logging in (docs/security-whitepaper.md, Section 5.3)
 */
export const getKeyDerivation = api(
  { expose: true, method: 'GET', path: '/api/users/:username/salt' },
  async ({ username }: SaltParams): Promise<SaltResponse> => {
    const derivation = await findKeyDerivation(username)
    if (!derivation) {
      throw APIError.notFound('user not found')
    }
    return derivation
  },
)

/**
 * A user's published keys (docs/security-whitepaper.md, Section 7.1). Only the server's word until checked against a greeting link or a known-users entry
 */
export const getPublishedKeys = api(
  { expose: true, method: 'GET', path: '/api/users/:id/keys' },
  async ({ id }: PublishedKeysParams): Promise<PublishedKeys> => {
    const keys = await orBadRequest(findPublishedKeys(id))
    if (!keys) {
      throw APIError.notFound('user not found')
    }
    return keys
  },
)

/**
 * Replace the account's salt, authentication key and published keys after a password change, along with the grants and known users sealed or signed under them, then end every other session (docs/security-whitepaper.md, Section 5.4)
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
    } else {
      await deleteOtherSessions(userID, sessionId)
    }
  },
)

/**
 * A free username to register with. The user doesn't choose their own (docs/security-whitepaper.md, Section 5.6)
 */
export const generateUsername = api(
  { expose: true, method: 'GET', path: '/api/users/username' },
  async (): Promise<GeneratedUsername> => ({
    username: await getUniqueRandomUsername(),
  }),
)
