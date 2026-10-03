import { api, APIError, Query } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest } from '../lib/errors'
import { Caller, Row } from '../sync/types'
import { findWallets, lockWallet, unlockWallet } from './wallets.service'

interface FindParams {
  ids: Query<string[]>
}

interface FindResponse {
  rows: Row[] // Same shape as a wallet sync stream message
}

interface RotationParams {
  id: string
}

interface LockParams extends RotationParams {
  /**
   * Take the flag over from another session of the owner, which lost its token or expired while the rotation it started on this device was unfinished
   */
  takeOver?: boolean
}

/**
 * Only invoke on routes with auth: true
 */
function caller(): Caller {
  const { userID, sessionId } = getAuthData()!
  return { userId: userID, sessionId }
}

/**
 * Wallets among `ids` the caller holds a grant for, which the wallet stream cannot push: it carries a row only when the wallets table itself changes, so it delivers nothing for a wallet a new grant brings into reach, and it drops the rows of a wallet while the caller's grant on it is deleted
 */
export const find = api(
  { expose: true, auth: true, method: 'GET', path: '/api/wallets' },
  async ({ ids }: FindParams): Promise<FindResponse> => {
    return { rows: await orBadRequest(findWallets(caller().userId, ids)) }
  },
)

/**
 * Set the rotation flag of a wallet the caller owns, naming their session. Every other session looses access to the wallet until the same session clears it (docs/security-whitepaper.md, Section 8.3)
 *
 * Setting it again from the same session succeeds, so a rotation can resume. With `takeOver`, it succeeds even when another session holds it, so a rotation outlives the session that started it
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
 * Clear the rotation flag the caller's session set. Clearing a flag nobody holds succeeds, so a rotation can resume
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
