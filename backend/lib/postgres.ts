/**
 * Postgres error code raised when a value can't be parsed as its column's type, such as an id that isn't a UUID
 */
export const INVALID_TEXT_REPRESENTATION = '22P02'

/**
 * Postgres error classes raised when the schema refuses a value. Class 22 holds the data exceptions and class 23 the integrity constraint violations. Both are the caller's mistake, not the server's
 */
const REFUSED_VALUE_CLASSES = ['22', '23']

/**
 * Shape of a Postgres error code (SQLSTATE): five digits or capital letters
 */
const SQLSTATE = /^[0-9A-Z]{5}$/

/**
 * Get the Postgres error code of `err`, or of the first error it wraps that has one
 *
 * Drizzle wraps the driver's error in its own error
 */
export function postgresCode(err: unknown): string | undefined {
  for (let e = err; e instanceof Error; e = e.cause) {
    const code = (e as { code?: unknown }).code
    if (typeof code === 'string' && SQLSTATE.test(code)) {
      return code
    }
  }
  return undefined
}

/**
 * Returns true if Postgres refused a value because of the schema
 *
 * For example a value its column can't parse, an empty required column, a foreign key to a missing row, or a duplicate
 */
export function isRefusedValue(err: unknown): boolean {
  const code = postgresCode(err)
  return code !== undefined && REFUSED_VALUE_CLASSES.includes(code.slice(0, 2))
}
