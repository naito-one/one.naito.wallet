import { api, APIError } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest, translated } from '../lib/errors'
import { AccountSuspendedError, Caller } from '../sync/types'
import {
  ApiKeyInfo,
  createApiKey,
  deleteApiKey,
  KeyWallet,
  keyWallets,
  listApiKeys,
  NewApiKey,
} from './apiKeys.service'

interface ListResponse {
  keys: ApiKeyInfo[]
}

interface DeleteParams {
  id: string
}

interface CurrentResponse {
  /**
   * The user who created the key
   */
  userId: string
  /**
   * The key's id, which its copies of the domain keys are bound to
   */
  keyId: string
  wallets: KeyWallet[]
}

/**
 * Store a new API key of the caller
 */
export const create = api(
  { expose: true, auth: true, method: 'POST', path: '/api/api-keys' },
  async (key: NewApiKey): Promise<void> => {
    const result = await orBadRequest(createApiKey(getAuthData()!.userID, key))
    if (result === 'not_held') {
      throw APIError.permissionDenied(
        'the key asks for a wallet or an access level the user does not hold',
      )
    }
    if (result === 'stale') {
      throw translated(
        APIError.failedPrecondition(
          "one of the wallets' keys changed since the client unwrapped it",
        ),
        'apiKeyStaleGrant',
      )
    }
    if (result === 'locked') {
      throw translated(
        APIError.aborted('one of the wallets is being rotated'),
        'rotationHeldElsewhere',
      )
    }
  },
)

/**
 * List the caller's API keys
 */
export const list = api(
  { expose: true, auth: true, method: 'GET', path: '/api/api-keys' },
  async (): Promise<ListResponse> => {
    return { keys: await listApiKeys(getAuthData()!.userID) }
  },
)

/**
 * Delete one of the caller's API keys. The client rotates the wallets the key reached first
 */
export const remove = api(
  { expose: true, auth: true, method: 'DELETE', path: '/api/api-keys/:id' },
  async ({ id }: DeleteParams): Promise<void> => {
    if (!(await orBadRequest(deleteApiKey(getAuthData()!.userID, id)))) {
      throw APIError.notFound('no such API key')
    }
  },
)

/**
 * Get the wallets the calling API key reaches, each with the key's copy of its domain key
 */
export const current = api(
  {
    expose: true,
    auth: true,
    method: 'GET',
    path: '/api/api-keys/current',
    tags: ['sdk'],
  },
  async (): Promise<CurrentResponse> => {
    const { userID, sessionId, apiKeyId } = getAuthData()!
    if (!apiKeyId) {
      throw APIError.permissionDenied('only an API key can call this endpoint')
    }
    const caller: Caller = { userId: userID, sessionId, apiKeyId }
    try {
      return {
        userId: userID,
        keyId: apiKeyId,
        wallets: await keyWallets(caller),
      }
    } catch (err) {
      if (err instanceof AccountSuspendedError) {
        throw APIError.failedPrecondition(err.message)
      }
      throw err
    }
  },
)
