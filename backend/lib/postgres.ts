/**
 * Postgres's error codes for a value its schema refuses, which is the caller's mistake rather than the server's: `invalid_text_representation` for a value its column's type can't parse, such as an id that isn't a UUID, `foreign_key_violation` and `unique_violation`
 */
const REFUSED_VALUE = new Set(['22P02', '23503', '23505'])

/**
 * A Postgres error code, a SQLSTATE of five digits or capital letters
 */
const SQLSTATE = /^[0-9A-Z]{5}$/

/**
 * The Postgres error code of `err`, or of an error it wraps. Drizzle wraps the driver's error in its own, and a wrapper may carry a code of its own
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
 * Whether `err` is Postgres refusing a value because of the schema: one its column's type can't parse, a foreign key to nothing, or a duplicate
 */
export function isRefusedValue(err: unknown): boolean {
  const code = postgresCode(err)
  return code !== undefined && REFUSED_VALUE.has(code)
}
