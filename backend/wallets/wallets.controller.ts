import { api, APIError, Query } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest } from '../lib/errors'
import { Caller, Row } from '../sync/types'
import { findWallets, lockWallet, unlockWallet } from './wallets.service'

interface FindParams {
  ids: Query<string[]>
}

interface FindResponse {
  rows: Row[] // same shape as a `wallets` stream message
}

interface RotationParams {
  id: string
}

interface LockParams extends RotationParams {
  /**
   * Take the lock over from another session of the owner
   *
   * Used when the session that started the rotation on this device expired or lost its token
   */
  takeOver?: boolean
}

/**
 * Get the caller of an endpoint. Only call it on endpoints with `auth: true`
 */
function caller(): Caller {
  const { userID, sessionId } = getAuthData()!
  return { userId: userID, sessionId }
}

/**
 * Get the wallets among `ids` the caller holds a grant on
 *
 * The `wallets` stream only pushes a wallet when its row changes. So a client fetches the wallet here when a new grant gives it access
 */
export const find = api(
  { expose: true, auth: true, method: 'GET', path: '/api/wallets' },
  async ({ ids }: FindParams): Promise<FindResponse> => {
    return { rows: await orBadRequest(findWallets(caller().userId, ids)) }
  },
)

/**
 * Lock a wallet the caller owns for a key rotation by their session (docs/security-whitepaper.md, Section 8.3)
 *
 * Every other session loses access to the wallet until this session unlocks it. Locking again from the same session succeeds, so a rotation can resume. With `takeOver`, it also succeeds when another session holds the lock
 */
export const lockRotation = api(
  {
    expose: true,
    auth: true,
    method: 'POST',
    path: '/api/wallets/:id/rotation',
  },
  async ({ id, takeOver }: LockParams): Promise<void> => {
    const result = await orBadRequest(lockWallet(caller(), id, takeOver))
    if (result === 'not_owner') {
      throw APIError.permissionDenied(
        'only the owner of a wallet can rotate it',
      )
    }
    if (result === 'held_elsewhere') {
      throw APIError.failedPrecondition(
        'another session is rotating this wallet',
      )
    }
  },
)

/**
 * Unlock the rotation lock of the caller's session. Succeeds when nobody holds the lock, so a rotation can resume
 */
export const unlockRotation = api(
  {
    expose: true,
    auth: true,
    method: 'DELETE',
    path: '/api/wallets/:id/rotation',
  },
  async ({ id }: RotationParams): Promise<void> => {
    if (!(await orBadRequest(unlockWallet(caller(), id)))) {
      throw APIError.failedPrecondition(
        'another session is rotating this wallet',
      )
    }
  },
)
