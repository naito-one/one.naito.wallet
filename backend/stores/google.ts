import { Duration } from 'luxon'
import { sign } from 'node:crypto'
import { STORE_PRODUCT } from '../lib/shared'
import { StoreError, storeFetch, type StoreSubscription } from './errors'
import { PlayServiceAccount } from './secrets'

// every call to Google Play goes through this module, so tests can replace it

/**
 * App id of the Google Play build
 */
const PACKAGE = 'one.naito.wallet.play'

const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases`
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

/**
 * States of a subscription that still pays until its `expiryTime`. In every other state, such as on hold or refunded, the user has no access
 */
const PAYING_STATES = [
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
  // cancelled, but not expired yet
  'SUBSCRIPTION_STATE_CANCELED',
]

export interface GoogleSubscription extends StoreSubscription {
  /**
   * False until we acknowledge the purchase. Google refunds it if we don't within 3 days
   */
  acknowledged: boolean
}

/**
 * A `SubscriptionPurchaseV2`, with only the fields we read
 */
interface SubscriptionPurchase {
  subscriptionState?: string
  lineItems?: {
    expiryTime?: string
    autoRenewingPlan?: { autoRenewEnabled?: boolean }
  }[]
  acknowledgementState?: string
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string }
}

/**
 * The access token of the service account, and when it expires in ms since the epoch
 */
let accessToken: { value: string; expiresAt: number } | undefined

/**
 * Returns true if the secret Google Play calls need is set
 */
export function googleConfigured(): boolean {
  try {
    return Boolean(PlayServiceAccount())
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    return false
  }
}

/**
 * Get an access token of the service account, through Google's OAuth 2.0 flow for server to server calls
 */
async function authorization(): Promise<string> {
  if (accessToken && accessToken.expiresAt > Date.now()) {
    return `Bearer ${accessToken.value}`
  }
  let account: { client_email: string; private_key: string }
  try {
    account = JSON.parse(PlayServiceAccount())
  } catch {
    // no cause. a JSON error quotes the text it failed to parse, and here that text is the secret
    throw new StoreError('PlayServiceAccount is not a service account key')
  }
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const issuedAt = Math.floor(Date.now() / 1000)
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: TOKEN_URL,
    iat: issuedAt,
    exp: issuedAt + 3600,
  })}`
  const signature = sign('sha256', Buffer.from(unsigned), account.private_key)
  const response = await storeFetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature.toString('base64url')}`,
    }),
  })
  if (!response.ok) {
    throw new StoreError('Google refused the service account', response.status)
  }
  const { access_token, expires_in } = (await response.json()) as {
    access_token: string
    expires_in: number
  }
  // a minute early, so a token never expires on its way to Google
  const margin = Duration.fromObject({ minutes: 1 }).toMillis()
  accessToken = {
    value: access_token,
    expiresAt: Date.now() + expires_in * 1000 - margin,
  }
  return `Bearer ${access_token}`
}

/**
 * Call the Google Play Developer API
 */
async function request(method: 'GET' | 'POST', url: string): Promise<Response> {
  return storeFetch(url, {
    method,
    headers: { authorization: await authorization() },
  })
}

/**
 * Get a subscription from Google Play. Undefined if Google doesn't know the purchase token
 *
 * @throws StoreError when Google fails
 */
export async function readGoogleSubscription(
  purchaseToken: string,
): Promise<GoogleSubscription | undefined> {
  const response = await request(
    'GET',
    `${API}/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`,
  )
  // 410 for a purchase that expired more than 60 days ago
  if (response.status === 404 || response.status === 410) {
    return undefined
  }
  if (!response.ok) {
    throw new StoreError(
      'Google failed to read a subscription',
      response.status,
    )
  }
  const purchase = (await response.json()) as SubscriptionPurchase
  const expiryTime = Math.max(
    0,
    ...(purchase.lineItems ?? []).map(({ expiryTime }) =>
      expiryTime ? Date.parse(expiryTime) : 0,
    ),
  )
  const paying = PAYING_STATES.includes(purchase.subscriptionState ?? '')
  return {
    id: purchaseToken,
    expiresAt: new Date(paying ? expiryTime : Math.min(expiryTime, Date.now())),
    token:
      purchase.externalAccountIdentifiers?.obfuscatedExternalAccountId ?? null,
    renews: (purchase.lineItems ?? []).some(
      ({ autoRenewingPlan }) => autoRenewingPlan?.autoRenewEnabled,
    ),
    acknowledged:
      purchase.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
  }
}

/**
 * Call one of the actions of the v1 subscriptions API on `purchaseToken`
 */
async function subscriptionAction(
  purchaseToken: string,
  action: 'acknowledge' | 'cancel',
) {
  const response = await request(
    'POST',
    `${API}/subscriptions/${STORE_PRODUCT}/tokens/${encodeURIComponent(purchaseToken)}:${action}`,
  )
  if (!response.ok) {
    throw new StoreError(
      `Google failed to ${action} a subscription`,
      response.status,
    )
  }
}

/**
 * Tell Google we delivered the purchase, so it isn't refunded
 *
 * @throws StoreError when Google fails
 */
export async function acknowledgeGoogleSubscription(purchaseToken: string) {
  await subscriptionAction(purchaseToken, 'acknowledge')
}

/**
 * Stop the renewals of a subscription. The time already paid stays
 *
 * @throws StoreError when Google fails
 */
export async function cancelGoogleSubscription(purchaseToken: string) {
  await subscriptionAction(purchaseToken, 'cancel')
}
