import { APIError } from 'encore.dev/api'
import { postgresCode } from './postgres'

/**
 * Postgres's `invalid_text_representation`, raised for a value its column's type can't parse, such as an id that isn't a UUID
 */
const INVALID_TEXT_REPRESENTATION = '22P02'

/**
 * `promise`, with a value Postgres can't parse turned into a 400 rather than a 500, since a malformed id is the caller's mistake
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
