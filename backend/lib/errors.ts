import { APIError } from 'encore.dev/api'
import { INVALID_TEXT_REPRESENTATION, postgresCode } from './postgres'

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
