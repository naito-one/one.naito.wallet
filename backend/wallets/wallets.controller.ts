import { api, APIError, Query } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest, paymentRequired, translated } from '../lib/errors'
import { AccountSuspendedError, Caller, Row } from '../sync/types'
import {
  findWallets,
  lockWallet,
  rotationLock,
  unlockWallet,
} from './wallets.service'

interface FindParams {
  ids: Query<string[]>
}

interface FindResponse {
  rows: Row[] // same shape as a `wallets` stream message
}

interface RotationParams {
  id: string
}

interface LockResponse {
  /**
   * Lease of the lock the caller's session holds. A session taking the lock gets a new one, and one already holding it keeps its own. `wallets.rotation_lease` carries it to every holder
   */
  leaseId: string
}

interface LockStateResponse {
  /**
   * Who holds the lock: the caller's session, another session, or nobody
   */
  state: 'held' | 'held_elsewhere' | 'free'
}

interface LockParams extends RotationParams {
  /**
   * Take the lock over from another session of the owner
   *
   * Used to start a rotation over from another device when the device that started it is lost (docs/security-whitepaper.md, Section 8.3)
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

// to the client, `failed_precondition` means the account has to pay first, so a lock conflict is `aborted`
function heldElsewhere() {
  return translated(
    APIError.aborted('another session is rotating this wallet'),
    'rotationHeldElsewhere',
  )
}

/**
 * Get the wallets among `ids` the caller holds a grant on
 *
 * The `wallets` stream only pushes a wallet when its row changes. So a client fetches the wallet here when a new grant gives it access
 */
export const find = api(
  { expose: true, auth: true, method: 'GET', path: '/api/wallets' },
  async ({ ids }: FindParams): Promise<FindResponse> => {
    try {
      return { rows: await orBadRequest(findWallets(caller(), ids)) }
    } catch (err) {
      if (err instanceof AccountSuspendedError) {
        throw APIError.failedPrecondition(err.message)
      }
      throw err
    }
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
  async ({ id, takeOver }: LockParams): Promise<LockResponse> => {
    const result = await orBadRequest(lockWallet(caller(), id, takeOver))
    if (result === 'not_owner') {
      throw APIError.permissionDenied(
        'only the owner of a wallet can rotate it',
      )
    }
    if (result === 'payment_required') {
      throw paymentRequired()
    }
    if (result === 'held_elsewhere') {
      throw heldElsewhere()
    }
    return result
  },
)

/**
 * Read who holds the rotation lock of a wallet the caller owns, without taking it
 *
 * A resumed rotation checks the lock here instead of taking it again. Another session may have taken the rotation over and released the lock, and the resumed rotation's key is then dead
 */
export const getRotationLock = api(
  {
    expose: true,
    auth: true,
    method: 'GET',
    path: '/api/wallets/:id/rotation',
  },
  async ({ id }: RotationParams): Promise<LockStateResponse> => {
    const state = await orBadRequest(rotationLock(caller(), id))
    if (state === 'not_owner') {
      throw APIError.permissionDenied(
        'only the owner of a wallet can rotate it',
      )
    }
    return { state }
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
      throw heldElsewhere()
    }
  },
)
