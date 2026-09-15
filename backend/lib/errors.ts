import { APIError } from 'encore.dev/api'

/**
 * Postgres's `invalid_text_representation`, raised for a value its column's type can't parse, such as an id that isn't a UUID
 */
const INVALID_TEXT_REPRESENTATION = '22P02'

/**
 * Whether `err`, or an error it wraps, is Postgres refusing a value it can't parse. Drizzle wraps the driver's error in its own
 */
function isInvalidInput(err: unknown): boolean {
  for (let e = err; e instanceof Error; e = e.cause) {
    if ((e as { code?: string }).code === INVALID_TEXT_REPRESENTATION) {
      return true
    }
  }
  return false
}

/**
 * `promise`, with a value Postgres can't parse turned into a 400 rather than a 500, since a malformed id is the caller's mistake
 */
export async function orBadRequest<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise
  } catch (err) {
    if (isInvalidInput(err)) {
      throw APIError.invalidArgument('malformed id')
    }
    throw err
  }
}
