import { Duration } from 'luxon'
import { appMeta } from 'encore.dev'
import { frontendOrigin, RESULT_PAGE } from './resultPage'
import type { PaymentMethodName } from '../lib/shared'
import { PayrexxApiKey, PayrexxInstance, PayrexxWebhookKey } from './secrets'

// every call to Payrexx goes through this module, so tests can replace it

const API = 'https://api.payrexx.com/v1.19'

/**
 * How long a payment page takes a payment, in ms. Payrexx tells us nothing when a page expires unpaid, so the cleanup deletes its deposit
 */
export const PAGE_VALIDITY = Duration.fromObject({ hours: 24 }).toMillis()

/**
 * Payrexx is not configured, refused a request or couldn't be reached
 */
export class PayrexxError extends Error {
  /**
   * @param status The HTTP status Payrexx answered. Undefined when it couldn't be reached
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
      ![401, 403, 429].includes(this.status)
    )
  }
}

/**
 * Returns true if the secrets Payrexx payments need are set. That includes the webhook's signing key, since a payment is only credited through the webhook
 */
export function payrexxConfigured(): boolean {
  try {
    return Boolean(PayrexxInstance() && PayrexxApiKey() && PayrexxWebhookKey())
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    return false
  }
}

/**
 * Returns true if this environment takes test payments, and false if it takes real ones. Only production takes real ones
 *
 * Payrexx sets the mode on the instance, not on a request, so an instance in the other mode sends us payments we must not handle
 */
export function takesTestPayments(): boolean {
  return appMeta().environment.type !== 'production'
}

/**
 * Call the Payrexx API
 *
 * @param path After the API version, without the query
 * @returns The first entry of the answer's `data`. Every call we make is answered with one entry
 */
async function request<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body?: object,
): Promise<T> {
  let response: Response
  try {
    // inside the try, so a missing secret fails like an unreachable Payrexx
    response = await fetch(
      `${API}/${path}?instance=${encodeURIComponent(PayrexxInstance())}`,
      {
        method,
        headers: {
          'x-api-key': PayrexxApiKey(),
          accept: 'application/json',
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(
          Duration.fromObject({ seconds: 20 }).toMillis(),
        ),
      },
    )
  } catch (err) {
    throw new PayrexxError(
      `Failed to reach Payrexx for ${method} ${path}`,
      undefined,
      { cause: err },
    )
  }
  if (!response.ok) {
    throw new PayrexxError(
      `Payrexx answered ${response.status} to ${method} ${path}`,
      response.status,
    )
  }
  const answer = (await response.json().catch(() => undefined)) as
    { status?: string; data?: T[] } | undefined
  // Payrexx answers a charge it refuses with a 200 whose body says `error`
  if (answer?.status !== 'success') {
    throw new PayrexxError(`Payrexx refused ${method} ${path}`, response.status)
  }
  const [first] = answer.data ?? []
  if (first === undefined) {
    throw new PayrexxError(`Payrexx answered nothing to ${method} ${path}`)
  }
  return first
}

/**
 * Fields we read from a Payrexx transaction
 */
interface RawTransaction {
  id: number
  status: string
  referenceId?: string | null
  /**
   * In centimes
   */
  amount: number
  mode: string
  time: string
  invoice?: {
    currencyAlpha3?: string
    /**
     * In centimes
     */
    refundedAmount?: number
  } | null
}

/**
 * A Payrexx transaction, as we read it
 */
export interface PayrexxTransaction {
  id: number
  /**
   * `confirmed` once the payment arrived. A refund doesn't change it, since Payrexx makes the refund a transaction of its own
   */
  status: string
  /**
   * The transaction id of the deposit we created it for
   */
  referenceId: string
  currency: string
  /**
   * In centimes
   */
  amount: number
  /**
   * How much of `amount` went back to the payer, in centimes
   */
  refunded: number
  /**
   * True for a payment made in Payrexx's test mode. It moves no money
   */
  test: boolean
  /**
   * When the payment was made
   */
  time: Date
}

/**
 * Read the transaction `id`. Payrexx doesn't return the token a transaction created or charged here. A webhook delivery names it, and so does the payment page it was paid on
 */
export async function readTransaction(id: number): Promise<PayrexxTransaction> {
  const raw = await request<RawTransaction>('GET', `Transaction/${id}/`)
  return {
    id: raw.id,
    status: raw.status,
    referenceId: raw.referenceId ?? '',
    currency: raw.invoice?.currencyAlpha3 ?? '',
    amount: raw.amount,
    refunded: raw.invoice?.refundedAmount ?? 0,
    test: raw.mode === 'TEST',
    time: new Date(raw.time),
  }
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
   * True to have Payrexx save the payment method as a token. Renewals charge that token
   */
  recurring: boolean
}

export interface PaymentPage {
  /**
   * The Payrexx Gateway. An attempt to pay on the page makes a transaction, and a recurring one makes a token and a charge on it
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
  const page = `${frontendOrigin()}${RESULT_PAGE}`
  const { id, link } = await request<PaymentPage>('POST', 'Gateway/', {
    amount,
    currency: 'CHF',
    purpose: 'naito Wallet',
    // we name a method the way Payrexx does
    pm: [method],
    referenceId: transactionId,
    successRedirectUrl: `${page}success`,
    failedRedirectUrl: `${page}failed`,
    // also where an expired page sends the payer
    cancelRedirectUrl: `${page}failed`,
    // Payrexx's own result page would only stand between the payer and ours
    skipResultPage: true,
    validity: Duration.fromMillis(PAGE_VALIDITY).as('minutes'),
    // the first payment is charged on the token as soon as Payrexx has saved it
    ...(recurring
      ? { preAuthorization: true, chargeOnAuthorization: true }
      : {}),
  })
  return { id, link }
}

/**
 * Fields we read from a Payrexx Gateway
 */
interface RawPage {
  invoices?: {
    transactions?: { id: number; preAuthorizationId?: number | null }[]
  }[]
}

/**
 * Read which token the payment `transactionId` was charged on, from the payment page `pageId` it was paid on
 *
 * @returns Null for a payment charged without a token, such as a single payment, and for one not made on this page
 */
export async function readPageToken(
  pageId: number,
  transactionId: number,
): Promise<number | null> {
  const { invoices = [] } = await request<RawPage>('GET', `Gateway/${pageId}/`)
  const paid = invoices
    .flatMap(({ transactions = [] }) => transactions)
    .find(({ id }) => id === transactionId)
  return paid?.preAuthorizationId || null
}

/**
 * Delete the payment page `id`, so nobody can pay on it any more
 *
 * Payrexx refuses to delete a page already deleted, and one already paid. Neither can be deleted, so both count as done
 */
export async function deletePaymentPage(id: number): Promise<void> {
  try {
    await request('DELETE', `Gateway/${id}/`)
  } catch (err) {
    if (!(err instanceof PayrexxError && err.status === 400)) {
      throw err
    }
  }
}

/**
 * Charge `amount` centimes on the token `tokenId`. Payrexx only answers once the payment method accepted or declined the charge
 *
 * @param transactionId The transaction id of the deposit holding the token
 * @returns The id of the charge's transaction, `declined` if the payment method refused it, or `token_gone` if the token was deleted
 */
export async function charge({
  tokenId,
  amount,
  transactionId,
}: {
  tokenId: number
  amount: number
  transactionId: string
}): Promise<number | 'declined' | 'token_gone'> {
  try {
    const { id } = await request<{ id: number }>(
      'POST',
      `Transaction/${tokenId}/`,
      { amount, purpose: 'naito Wallet', referenceId: transactionId },
    )
    return id
  } catch (err) {
    // a refused charge is the only 200 that isn't a success
    if (!(err instanceof PayrexxError && err.status === 200)) {
      throw err
    }
  }
  // the refusal reads the same for a declined charge and a deleted token, but only a deleted token can't be read
  try {
    await request('GET', `Transaction/${tokenId}/`)
    return 'declined'
  } catch (err) {
    if (err instanceof PayrexxError && err.status === 404) {
      return 'token_gone'
    }
    throw err
  }
}

/**
 * Refund `amount` centimes of the transaction `transactionId`
 *
 * Payrexx refuses to refund more than is left. The caller reads the transaction first and asks for what is left, so a second call after a lost answer refunds nothing twice
 */
export async function refund(
  transactionId: number,
  amount: number,
): Promise<void> {
  await request('POST', `Transaction/${transactionId}/refund`, { amount })
}

/**
 * Delete the token `id`, so nothing can charge it again. A token Payrexx no longer finds counts as deleted
 */
export async function deleteToken(id: number): Promise<void> {
  try {
    await request('DELETE', `Transaction/${id}/`)
  } catch (err) {
    if (!(err instanceof PayrexxError && err.status === 404)) {
      throw err
    }
  }
}
