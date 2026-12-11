import { APIError } from 'encore.dev/api'
import { INVALID_TEXT_REPRESENTATION, postgresCode } from './postgres'
import type { ErrorKey } from './shared'

/**
 * Await `promise`, and throw a 400 if Postgres couldn't parse one of its values
 *
 * A malformed id is the caller's mistake, so it must not become a 500
 */
export async function orBadRequest<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise
  } catch (err) {
    if (postgresCode(err) === INVALID_TEXT_REPRESENTATION) {
      throw APIError.invalidArgument('malformed id')
    }
    throw err
  }
}

/**
 * Add the key the frontend translates `error` with, and `details` the translation needs. Only use it for an error a user can cause
 */
export function translated(
  error: APIError,
  i18n: ErrorKey,
  details: Record<string, string> = {},
): APIError {
  return error.withDetails({ ...details, i18n })
}

/**
 * Refuse a request that only an account with time paid may make, such as starting a key rotation. The grace period doesn't count
 */
export function paymentRequired(): APIError {
  return translated(
    APIError.failedPrecondition('this account has no time paid'),
    'paymentRequired',
  )
}
