import { Duration } from 'luxon'
import { appMeta } from 'encore.dev'
import log from 'encore.dev/log'
import { createHmac, createPublicKey, type KeyObject } from 'node:crypto'
import { PAYMENT_METHODS, type PaymentMethodName } from '../lib/shared'
import {
  PostFinanceAuthKey,
  PostFinanceSpaceId,
  PostFinanceUserId,
} from './secrets'

// every call to PostFinance Checkout goes through this module, so tests can replace it

const ORIGIN = 'https://checkout.postfinance.ch'
const API_PATH = '/api/v2.0'

/**
 * Path of the subscription page PostFinance sends the payer back to, followed by `success` or `failed`
 */
// a deployed backend redirects `/subscription` to `/subscription/` and drops the query, so we keep the trailing slash
const RESULT_PAGE = '/subscription/?payment='

/**
 * Get the origin serving the frontend's pages
 */
function frontendOrigin(): string {
  // under `encore run`, the frontend runs on the Nuxt dev server
  // we can't check the cloud, because a self-hosted deployment is "local" too
  if (appMeta().environment.name === 'local') {
    return 'http://localhost:3000'
  }
  // a deployed backend serves the frontend itself, so its pages share the API's base URL
  return appMeta().apiBaseUrl
}

/**
 * Least time between two fetches of a signing key we don't know yet, in ms
 */
const KEY_FETCH_INTERVAL = Duration.fromObject({ seconds: 10 }).toMillis()

/**
 * PostFinance is not configured, refused a request or couldn't be reached
 */
export class PostFinanceError extends Error {
  /**
   * @param status The HTTP status PostFinance answered. Undefined when it couldn't be reached
   */
  constructor(
    message: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options)
  }

  /**
   * True if sending the same request again gets the same answer
   */
  get permanent(): boolean {
    return (
      this.status !== undefined &&
      this.status >= 400 &&
      this.status < 500 &&
      ![401, 403, 409, 429].includes(this.status)
    )
  }
}

/**
 * Returns true if the secrets PostFinance calls need are set
 */
export function postFinanceConfigured(): boolean {
  try {
    return Boolean(
      PostFinanceSpaceId() && PostFinanceUserId() && PostFinanceAuthKey(),
    )
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    return false
  }
}

/**
 * Build the `Authorization` header of a request. PostFinance expects an HS256 JWT over the method and path, signed with the application user's authentication key
 */
function authorization(method: string, requestPath: string): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const unsigned = `${encode({ alg: 'HS256', typ: 'JWT', ver: 1 })}.${encode({
    sub: PostFinanceUserId(),
    iat: Math.floor(Date.now() / 1000),
    requestPath,
    requestMethod: method,
  })}`
  const signature = createHmac(
    'sha256',
    Buffer.from(PostFinanceAuthKey(), 'base64'),
  )
    .update(unsigned)
    .digest('base64url')
  return `Bearer ${unsigned}.${signature}`
}

/**
 * Call the PostFinance API
 *
 * @param path After `/api/v2.0`, with its query
 * @returns The parsed JSON body, the text of a plain text body, or undefined for an empty one
 */
async function request<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body?: object,
): Promise<T> {
  let response: Response
  try {
    // inside the try, so a missing secret fails like an unreachable PostFinance
    const requestPath = `${API_PATH}${path}`
    response = await fetch(`${ORIGIN}${requestPath}`, {
      method,
      headers: {
        authorization: authorization(method, requestPath),
        space: PostFinanceSpaceId(),
        accept: 'application/json, text/plain',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(
        Duration.fromObject({ seconds: 20 }).toMillis(),
      ),
    })
  } catch (err) {
    throw new PostFinanceError(
      `Failed to reach PostFinance for ${method} ${path}`,
      undefined,
      { cause: err },
    )
  }
  if (!response.ok) {
    throw new PostFinanceError(
      `PostFinance answered ${response.status} to ${method} ${path}`,
      response.status,
    )
  }
  const text = await response.text()
  if (!text) {
    return undefined as T
  }
  return response.headers.get('content-type')?.includes('json')
    ? JSON.parse(text)
    : (text as T)
}

/**
 * Fields we read from a PostFinance transaction
 */
interface RawTransaction {
  id: number
  state: string
  merchantReference?: string
  currency: string
  /**
   * In francs
   */
  completedAmount?: number
  /**
   * In francs
   */
  refundedAmount?: number
  token?: { id: number } | null
  completedOn?: string
  createdOn: string
}

/**
 * A PostFinance transaction, as we read it
 */
export interface PostFinanceTransaction {
  id: number
  /**
   * `FULFILL` once PostFinance says to deliver
   */
  state: string
  /**
   * The transaction id of the deposit we created it for
   */
  merchantReference: string
  currency: string
  /**
   * The completed amount, in centimes
   */
  amount: number
  /**
   * The token the transaction created or charged
   */
  tokenId: number | null
  completedOn: Date
}

function toTransaction(raw: RawTransaction): PostFinanceTransaction {
  return {
    id: raw.id,
    state: raw.state,
    merchantReference: raw.merchantReference ?? '',
    currency: raw.currency,
    amount: Math.round((raw.completedAmount ?? 0) * 100),
    tokenId: raw.token?.id ?? null,
    completedOn: new Date(raw.completedOn ?? raw.createdOn),
  }
}

/**
 * Create a CHF transaction of `amount` centimes for the deposit `transactionId`
 *
 * @param fields Added to the fields every transaction we create shares
 */
async function createTransaction(
  amount: number,
  transactionId: string,
  fields: object,
): Promise<RawTransaction> {
  return request<RawTransaction>('POST', '/payment/transactions', {
    currency: 'CHF',
    merchantReference: transactionId,
    lineItems: [
      {
        uniqueId: 'time',
        name: 'Naito Wallet',
        quantity: 1,
        amountIncludingTax: amount / 100,
        type: 'PRODUCT',
      },
    ],
    // only production can charge a real card
    environmentSelectionStrategy:
      appMeta().environment.type === 'production'
        ? 'FORCE_PRODUCTION_ENVIRONMENT'
        : 'FORCE_TEST_ENVIRONMENT',
    // we never complete a transaction by hand
    completionBehavior: 'COMPLETE_IMMEDIATELY',
    ...fields,
  })
}

export interface PaymentPageRequest {
  /**
   * In centimes
   */
  amount: number
  method: PaymentMethodName
  /**
   * The transaction id of the deposit
   */
  transactionId: string
  /**
   * True to have PostFinance store the card as a token. Renewals charge that token
   */
  recurring: boolean
}

export interface PaymentPage {
  /**
   * The PostFinance transaction the page pays. A payer retrying on the page makes another attempt on it, never another transaction
   */
  id: number
  /**
   * The page to send the payer to
   */
  link: string
}

/**
 * Create a payment page for one deposit. The page offers only `method`
 */
export async function createPaymentPage({
  amount,
  method,
  transactionId,
  recurring,
}: PaymentPageRequest): Promise<PaymentPage> {
  // the configurations belong to the space, so their ids differ between spaces
  const { data } = await request<{
    data: { id: number; state: string; paymentMethod: { id: number } }[]
  }>('GET', '/payment/method-configurations?limit=100')
  const allowed = data
    .filter(
      (configuration) =>
        configuration.state === 'ACTIVE' &&
        configuration.paymentMethod.id === PAYMENT_METHODS[method].postfinance,
    )
    .map((configuration) => configuration.id)
  if (allowed.length === 0) {
    throw new PostFinanceError(`The space offers no ${method} payment`)
  }
  const page = `${frontendOrigin()}${RESULT_PAGE}`
  const { id } = await createTransaction(amount, transactionId, {
    customersPresence: 'VIRTUAL_PRESENT',
    allowedPaymentMethodConfigurations: allowed,
    successUrl: `${page}success`,
    // also where a cancelled payment goes
    failedUrl: `${page}failed`,
    ...(recurring ? { tokenizationMode: 'FORCE_CREATION' } : {}),
  })
  const link = await request<string>(
    'GET',
    `/payment/transactions/${id}/payment-page-url`,
  )
  return { id, link }
}

export async function readTransaction(
  id: number,
): Promise<PostFinanceTransaction> {
  return toTransaction(
    await request<RawTransaction>('GET', `/payment/transactions/${id}`),
  )
}

/**
 * Create a renewal charge of `amount` centimes on the token `tokenId`, without processing it
 *
 * @param transactionId The transaction id of the deposit holding the token
 * @returns The new transaction's id, or `token_gone` if the token was deleted
 */
export async function createCharge({
  tokenId,
  amount,
  transactionId,
}: {
  tokenId: number
  amount: number
  transactionId: string
}): Promise<number | 'token_gone'> {
  try {
    const token = await request<{ state: string }>(
      'GET',
      `/payment/tokens/${tokenId}`,
    )
    if (token.state !== 'ACTIVE') {
      return 'token_gone'
    }
  } catch (err) {
    if (err instanceof PostFinanceError && err.status === 404) {
      return 'token_gone'
    }
    throw err
  }
  const { id } = await createTransaction(amount, transactionId, {
    token: tokenId,
    customersPresence: 'NOT_PRESENT',
  })
  return id
}

/**
 * Charge the renewal transaction `id`, which PostFinance answers synchronously for a card
 */
export async function processCharge(
  id: number,
): Promise<PostFinanceTransaction> {
  return toTransaction(
    await request<RawTransaction>(
      'POST',
      `/payment/transactions/${id}/process-without-interaction`,
    ),
  )
}

/**
 * Refund `amount` centimes of the transaction `transactionId`
 *
 * The refund's `externalId` is built from the transaction id. PostFinance answers a second call with the refund it already made
 */
export async function refund(
  transactionId: number,
  amount: number,
): Promise<void> {
  try {
    await request('POST', '/payment/refunds', {
      transaction: transactionId,
      amount: amount / 100,
      externalId: `refund-${transactionId}`,
      type: 'MERCHANT_INITIATED_ONLINE',
    })
  } catch (err) {
    if (!(err instanceof PostFinanceError && err.status === 422)) {
      throw err
    }
    // nothing may be left to refund, such as after a refund by hand in the back office
    const { completedAmount = 0, refundedAmount = 0 } =
      await request<RawTransaction>(
        'GET',
        `/payment/transactions/${transactionId}`,
      )
    if (refundedAmount < completedAmount) {
      throw err
    }
    log.warn('A transaction to refund was already refunded', { transactionId })
  }
}

/**
 * Delete the token `id`, so nothing can charge it again. A token already deleted or not found counts as deleted
 */
export async function deleteToken(id: number): Promise<void> {
  try {
    await request('DELETE', `/payment/tokens/${id}`)
  } catch (err) {
    if (!(err instanceof PostFinanceError && err.permanent)) {
      throw err
    }
    const token = await request<{ state: string }>(
      'GET',
      `/payment/tokens/${id}`,
    ).catch((readErr) => {
      if (readErr instanceof PostFinanceError && readErr.status === 404) {
        return { state: 'DELETED' }
      }
      throw readErr
    })
    if (token.state !== 'DELETED') {
      throw err
    }
  }
}

/**
 * Read a refund's type, and the transaction it refunds. A `CUSTOMER_INITIATED_*` type is a reversal, such as a chargeback
 */
export async function readRefund(
  id: number,
): Promise<{ type: string; transactionId: number }> {
  const { type, transaction } = await request<{
    type: string
    transaction: { id: number }
  }>('GET', `/payment/refunds/${id}`)
  return { type, transactionId: transaction.id }
}

const webhookKeys = new Map<string, KeyObject>()
let lastFailedKeyFetch = 0

/**
 * Get the public key PostFinance signs webhooks with under `keyId`
 *
 * Anyone can post to the webhook with a random key id. After a fetch fails, we fetch no unknown key for `KEY_FETCH_INTERVAL`, so such posts can't spend the request quota payments need. A real delivery refused meanwhile gets a 500, and PostFinance retries it
 */
export async function webhookKey(keyId: string): Promise<KeyObject> {
  const known = webhookKeys.get(keyId)
  if (known) {
    return known
  }
  if (Date.now() - lastFailedKeyFetch < KEY_FETCH_INTERVAL) {
    throw new PostFinanceError('A signing key fetch failed too recently')
  }
  let key: KeyObject
  try {
    const text = await request<string | undefined>(
      'GET',
      `/webhooks/encryption-keys/${encodeURIComponent(keyId)}`,
    )
    // PostFinance answers an unknown key id with an empty 200
    if (!text) {
      throw new PostFinanceError(`PostFinance has no signing key ${keyId}`, 404)
    }
    key = createPublicKey({
      key: Buffer.from(text.trim(), 'base64'),
      format: 'der',
      type: 'spki',
    })
  } catch (err) {
    lastFailedKeyFetch = Date.now()
    throw err
  }
  webhookKeys.set(keyId, key)
  return key
}
