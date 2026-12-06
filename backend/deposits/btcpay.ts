import { Duration } from 'luxon'
import { BTCPayApiKey, BTCPayStoreId, BTCPayUrl } from './secrets'
import { frontendOrigin, RESULT_PAGE } from './resultPage'

// every call to BTCPay Server's Greenfield API goes through this module, so tests can replace it

/**
 * BTCPay is not configured, refused a request or couldn't be reached
 */
export class BTCPayError extends Error {
  /**
   * @param status The HTTP status BTCPay answered. Undefined when it couldn't be reached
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
      ![401, 403, 408, 429].includes(this.status)
    )
  }
}

/**
 * Returns true if the secrets BTCPay calls need are set
 */
export function btcpayConfigured(): boolean {
  try {
    return Boolean(BTCPayUrl() && BTCPayStoreId() && BTCPayApiKey())
  } catch {
    // Encore throws for a secret whose environment variable isn't set
    return false
  }
}

/**
 * Call the Greenfield API on an invoice path of our store
 *
 * @param path After `/api/v1/stores/<store id>/invoices`
 * @returns The parsed JSON body
 */
async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: object,
): Promise<T> {
  let response: Response
  try {
    // inside the try, so a missing secret fails like an unreachable BTCPay
    const url = `${BTCPayUrl()}/api/v1/stores/${encodeURIComponent(BTCPayStoreId())}/invoices${path}`
    response = await fetch(url, {
      method,
      headers: {
        authorization: `token ${BTCPayApiKey()}`,
        accept: 'application/json',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(
        Duration.fromObject({ seconds: 20 }).toMillis(),
      ),
    })
  } catch (err) {
    throw new BTCPayError(
      `Failed to reach BTCPay for ${method} ${path}`,
      undefined,
      { cause: err },
    )
  }
  if (!response.ok) {
    throw new BTCPayError(
      `BTCPay answered ${response.status} to ${method} ${path}`,
      response.status,
    )
  }
  return response.json() as Promise<T>
}

/**
 * Fields we read from a Greenfield invoice
 */
interface RawInvoice {
  id: string
  status: string
  checkoutLink: string
  /**
   * Unix time, in seconds
   */
  monitoringExpiration: number
}

/**
 * Fields we read from each payment method of a Greenfield invoice
 */
interface RawPaymentMethod {
  /**
   * CHF per unit of the method's currency, fixed when the invoice was created
   */
  rate: string
  payments: {
    /**
     * In the method's currency
     */
    value: string
    /**
     * The part of `value` that pays the network fee BTCPay added, in the method's currency
     */
    fee: string
    status: 'Invalid' | 'Processing' | 'Settled'
  }[]
}

/**
 * A BTCPay invoice, as we read it
 */
export interface BTCPayInvoice {
  id: string
  /**
   * `New`, `Processing`, `Expired`, `Invalid` or `Settled`. A late or partial payment leaves an invoice `Expired`
   */
  status: string
  /**
   * The confirmed payments, net of the network fee BTCPay added, in centimes at the invoice's rate
   */
  settled: number
  /**
   * True while a payment waits for its confirmations
   */
  processing: boolean
  /**
   * When BTCPay stops watching the invoice. A payment arriving later is never recorded
   */
  monitoringEnd: Date
}

export interface Invoice {
  id: string
  /**
   * The checkout page to send the payer to
   */
  link: string
}

/**
 * Create a CHF invoice of `amount` centimes. It carries nothing that names the deposit, which finds it by its id
 */
export async function createInvoice(amount: number): Promise<Invoice> {
  const { id, checkoutLink } = await request<RawInvoice>('POST', '', {
    amount: (amount / 100).toFixed(2),
    currency: 'CHF',
    checkout: {
      redirectURL: `${frontendOrigin()}${RESULT_PAGE}btcpay`,
      redirectAutomatically: true,
    },
  })
  return { id, link: checkoutLink }
}

export async function readInvoice(id: string): Promise<BTCPayInvoice> {
  const path = `/${encodeURIComponent(id)}`
  // the payments last, so a payment confirming between the two calls counts as confirmed
  const invoice = await request<RawInvoice>('GET', path)
  const methods = await request<RawPaymentMethod[]>(
    'GET',
    `${path}/payment-methods`,
  )
  let settled = 0
  let processing = false
  for (const { rate, payments } of methods) {
    for (const { value, fee, status } of payments) {
      if (status === 'Settled') {
        settled += (Number(value) - Number(fee)) * Number(rate) * 100
      }
      processing ||= status === 'Processing'
    }
  }
  return {
    id: invoice.id,
    status: invoice.status,
    settled: Math.round(settled),
    processing,
    monitoringEnd: new Date(invoice.monitoringExpiration * 1000),
  }
}

/**
 * Mark the invoice `id` invalid, so its checkout page stops taking payments. An invoice BTCPay refuses to mark, such as one already expired or settled, is left as it is
 */
export async function invalidateInvoice(id: string): Promise<void> {
  try {
    await request('POST', `/${encodeURIComponent(id)}/status`, {
      status: 'Invalid',
    })
  } catch (err) {
    if (!(err instanceof BTCPayError && err.permanent)) {
      throw err
    }
  }
}

/**
 * Get the checkout page of the invoice `id`
 */
export function checkoutLink(id: string): string {
  return `${BTCPayUrl()}/i/${encodeURIComponent(id)}`
}
