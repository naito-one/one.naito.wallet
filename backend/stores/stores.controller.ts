import { api, APIError } from 'encore.dev/api'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { getAuthData } from '~encore/auth'
import log from '../lib/log'
import type { StoreName } from '../lib/shared'
import { StoreError } from './errors'
import {
  accountToken,
  claimSubscription,
  handleAppleNotification,
  handleGoogleNotification,
  storeConfigured,
} from './stores.service'

/**
 * Largest notification body we read. Apple's are a few KB
 */
const MAX_NOTIFICATION_BODY = 64 * 1024

interface AccountToken {
  /**
   * The token a store purchase of the caller carries, as Apple's `appAccountToken` and Google's `obfuscatedAccountId`
   */
  token: string
}

interface ClaimRequest {
  store: StoreName
  /**
   * Google's `purchaseToken`, or the id of any transaction of the Apple subscription
   */
  id: string
  /**
   * True for an Apple purchase StoreKit marks as sandbox, such as one from TestFlight. Google ignores it
   */
  sandbox?: boolean
}

/**
 * Get the token the caller's store purchases carry, right before a purchase
 */
export const token = api(
  { expose: true, auth: true, method: 'GET', path: '/api/stores/token' },
  async (): Promise<AccountToken> => {
    if (!storeConfigured('google') && !storeConfigured('apple')) {
      throw APIError.failedPrecondition(
        'this server sells no store subscription',
      )
    }
    // auth: true guarantees auth data
    return { token: accountToken(getAuthData()!.userID) }
  },
)

/**
 * Count a store subscription towards the caller's paid time. Called after a purchase, and at every start of a store build
 */
export const claim = api(
  {
    expose: true,
    auth: true,
    method: 'POST',
    path: '/api/stores/subscriptions',
  },
  async ({ store, id, sandbox }: ClaimRequest): Promise<void> => {
    let result: Awaited<ReturnType<typeof claimSubscription>>
    try {
      result = await claimSubscription(
        getAuthData()!.userID,
        store,
        id,
        sandbox,
      )
    } catch (err) {
      if (err instanceof StoreError) {
        log.error(err, 'Failed to claim a store subscription')
        throw APIError.unavailable('the store is unavailable')
      }
      throw err
    }
    if (result === 'off') {
      throw APIError.failedPrecondition(
        'this server sells no subscription through this store',
      )
    }
    if (result === 'not_found') {
      throw APIError.notFound('the store does not know this subscription')
    }
    if (result === 'other_account') {
      throw APIError.permissionDenied(
        'this subscription belongs to another account',
      )
    }
    // `expired` is no error. the subscription is real, it just no longer pays
  },
)

/**
 * Read the body of a notification, and answer it with the status `handle` resolves to
 */
async function notification(
  req: IncomingMessage,
  resp: ServerResponse,
  handle: (body: Buffer) => Promise<void>,
) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > MAX_NOTIFICATION_BODY) {
      resp.writeHead(413).end()
      return
    }
    chunks.push(chunk as Buffer)
  }
  try {
    await handle(Buffer.concat(chunks))
  } catch (err) {
    if (!(err instanceof StoreError)) {
      throw err
    }
    log.error(err, 'Failed to handle a store notification')
    // the store sends the notification again later
    resp.writeHead(503).end()
    return
  }
  resp.writeHead(200).end()
}

/**
 * Google Play's real-time developer notifications, pushed by a Pub/Sub push subscription
 */
export const googleNotification = api.raw(
  { expose: true, method: 'POST', path: '/api/stores/google' },
  (req, resp) => notification(req, resp, handleGoogleNotification),
)

/**
 * App Store Server Notifications V2
 */
export const appleNotification = api.raw(
  { expose: true, method: 'POST', path: '/api/stores/apple' },
  (req, resp) => notification(req, resp, handleAppleNotification),
)
