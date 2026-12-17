import { Duration } from 'luxon'

/**
 * A subscription as a store reports it
 */
export interface StoreSubscription {
  /**
   * Google's `purchaseToken`, or Apple's `originalTransactionId`
   */
  id: string
  /**
   * End of the time paid for. Now or earlier for a subscription that no longer pays, such as a refunded one
   */
  expiresAt: Date
  /**
   * The account token the purchase carried. Null if the purchase was made without one, such as through an Apple offer code
   */
  token: string | null
  /**
   * False once the user cancelled the subscription. A cancelled subscription still pays until `expiresAt`
   */
  renews: boolean
}

/**
 * A store is not configured, refused a request or couldn't be reached
 *
 * We log its message and its cause. Neither may hold the id of a subscription or a part of a secret
 */
export class StoreError extends Error {
  /**
   * @param message Says what failed. We add `status` to it
   * @param status The HTTP status the store answered. Undefined when it couldn't be reached
   */
  constructor(
    message: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(
      status === undefined ? message : `${message}, with status ${status}`,
      options,
    )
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
 * Call a store's API
 *
 * @returns The response, which may not be ok
 * @throws StoreError when the store couldn't be reached
 */
export async function storeFetch(
  url: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(
        Duration.fromObject({ seconds: 20 }).toMillis(),
      ),
    })
  } catch (err) {
    // only the origin. the path holds the id of a subscription
    throw new StoreError(`Failed to reach ${new URL(url).origin}`, undefined, {
      cause: err,
    })
  }
}

/**
 * Read the payload of a JWS without checking its signature
 *
 * Only for a JWS we fetched from the store ourselves over TLS, or one whose content we only use to ask the store again
 */
export function jwsPayload<T>(jws: string): T {
  return JSON.parse(
    Buffer.from(jws.split('.')[1] ?? '', 'base64url').toString(),
  )
}
