import { sign } from 'node:crypto'
import {
  jwsPayload,
  StoreError,
  storeFetch,
  type StoreSubscription,
} from './errors'
import { AppStoreIssuerId, AppStoreKeyId, AppStorePrivateKey } from './secrets'

// every call to the App Store goes through this module, so tests can replace it

/**
 * Bundle id of the iOS app
 */
const BUNDLE_ID = 'one.naito.wallet'

const PRODUCTION = 'https://api.storekit.itunes.apple.com'
const SANDBOX = 'https://api.storekit-sandbox.itunes.apple.com'

/**
 * Status of a subscription in Apple's billing grace period, which still pays until `gracePeriodExpiresDate`
 */
const BILLING_GRACE_PERIOD = 4

/**
 * A `StatusResponse` of the App Store Server API, with only the fields we read
 */
interface StatusResponse {
  data?: {
    lastTransactions?: {
      status: number
      signedTransactionInfo: string
      signedRenewalInfo?: string
    }[]
  }[]
}

/**
 * A `JWSTransactionDecodedPayload`, with only the fields we read. Dates are in ms since the epoch
 */
interface Transaction {
  originalTransactionId: string
  expiresDate?: number
  revocationDate?: number
  appAccountToken?: string
}

/**
 * Returns true if the secrets App Store calls need are set
 */
export function appleConfigured(): boolean {
  try {
    return Boolean(
      AppStoreIssuerId() && AppStoreKeyId() && AppStorePrivateKey(),
    )
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    return false
  }
}

/**
 * Build the `Authorization` header of a request. Apple expects an ES256 JWT signed with the in-app purchase key
 */
function authorization(): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const issuedAt = Math.floor(Date.now() / 1000)
  const unsigned = `${encode({ alg: 'ES256', kid: AppStoreKeyId(), typ: 'JWT' })}.${encode(
    {
      iss: AppStoreIssuerId(),
      iat: issuedAt,
      exp: issuedAt + 300,
      aud: 'appstoreconnect-v1',
      bid: BUNDLE_ID,
    },
  )}`
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: AppStorePrivateKey(),
    dsaEncoding: 'ieee-p1363',
  })
  return `Bearer ${unsigned}.${signature.toString('base64url')}`
}

/**
 * Get the subscription of any of its transactions from the App Store. Undefined if neither environment knows the transaction
 *
 * We sell one subscription, so we read the first one Apple lists
 *
 * @param sandbox True for a transaction StoreKit marks as sandbox, such as a TestFlight purchase. We ask the sandbox first, because production can refuse every request before the app is released
 * @throws StoreError when Apple fails
 */
export async function readAppleSubscription(
  transactionId: string,
  sandbox: boolean,
): Promise<StoreSubscription | undefined> {
  for (const origin of sandbox
    ? [SANDBOX, PRODUCTION]
    : [PRODUCTION, SANDBOX]) {
    let response: Response
    try {
      // inside the try, so a missing secret fails like an unreachable App Store
      response = await storeFetch(
        `${origin}/inApps/v1/subscriptions/${encodeURIComponent(transactionId)}`,
        { headers: { authorization: authorization() } },
      )
    } catch (err) {
      throw err instanceof StoreError
        ? err
        : new StoreError('Failed to call the App Store', undefined, {
            cause: err,
          })
    }
    // 400 for a malformed transaction id
    if (response.status === 404 || response.status === 400) {
      continue
    }
    if (!response.ok) {
      throw new StoreError(
        `Apple failed to read a subscription from ${origin}`,
        response.status,
      )
    }
    const latest = ((await response.json()) as StatusResponse).data?.[0]
      ?.lastTransactions?.[0]
    if (!latest) {
      return undefined
    }
    return subscription(
      latest.status,
      latest.signedTransactionInfo,
      latest.signedRenewalInfo,
    )
  }
  return undefined
}

/**
 * Get the subscription the latest transaction and renewal info of a status describe
 */
function subscription(
  status: number,
  signedTransaction: string,
  signedRenewal: string | undefined,
): StoreSubscription {
  const transaction = jwsPayload<Transaction>(signedTransaction)
  const renewal = signedRenewal
    ? jwsPayload<{ gracePeriodExpiresDate?: number; autoRenewStatus?: number }>(
        signedRenewal,
      )
    : {}
  const expiresAt =
    transaction.revocationDate ??
    (status === BILLING_GRACE_PERIOD
      ? renewal.gracePeriodExpiresDate
      : undefined) ??
    transaction.expiresDate ??
    0
  return {
    id: transaction.originalTransactionId,
    expiresAt: new Date(expiresAt),
    token: transaction.appAccountToken ?? null,
    // 0 once the user turned the automatic renewal off. Without renewal info, we assume it renews
    renews: renewal.autoRenewStatus !== 0,
  }
}
