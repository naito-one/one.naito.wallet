import { DrizzleQueryError } from 'drizzle-orm'
import pg from 'pg'

// the servers run with ENCORE_LOG=off and ENCORE_NOLOG, since Encore's own logs hold a line per request with the account that made it. this is the only way anything reaches the container's log
// the privacy policy promises the log holds no data about an account or a payment. so we never pass an id or a username, and `scrub` replaces the ids that error messages hold. it only knows the shape of an id: a username, such as `brave-otter-lamp`, goes through it unchanged

/**
 * Patterns of ids an error message may hold: UUIDs, numbers such as PostFinance's ids, and tokens such as BTCPay's invoice ids or Google's purchase tokens
 *
 * A token is 20 characters or more, with a digit or both letter cases. A URL's host is never one, so `https://oauth2.googleapis.com` stays readable
 */
const IDS = [
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
  /\d{5,}/g,
  /(?<![\w.+=-]|\/\/)(?=[\w.+=-]*\d)[\w.+=-]{20,}/g,
  /\b(?=[\w+=-]*[a-z])(?=[\w+=-]*[A-Z])[\w+=-]{20,}/g,
]

function scrub(text: string): string {
  return IDS.reduce(
    (scrubbed, pattern) => scrubbed.replace(pattern, ':id'),
    text,
  )
}

/**
 * Describe `err` and its causes on one line
 */
function describe(err: unknown): string {
  // its message holds the query and the values of its parameters
  if (err instanceof DrizzleQueryError) {
    return err.cause ? describe(err.cause) : 'DrizzleQueryError'
  }
  // Postgres can quote the refused value in its message, such as `invalid input syntax for type uuid: "alice"`. so we only write the error code, and the table, column or constraint
  if (err instanceof pg.DatabaseError) {
    const names = [err.table, err.column, err.constraint].filter(Boolean)
    return `DatabaseError ${err.code}${names.length ? ` on ${names.join(', ')}` : ''}`
  }
  if (!(err instanceof Error)) {
    return String(err)
  }
  // our provider errors keep the name `Error`, so the class tells them apart
  const own = `${err.constructor.name}: ${err.message}`
  return err.cause === undefined
    ? own
    : `${own}, caused by ${describe(err.cause)}`
}

function write(
  level: 'info' | 'warn' | 'error',
  message: string,
  err?: unknown,
) {
  const line = {
    time: new Date().toISOString(),
    level,
    message: scrub(message),
    ...(err === undefined
      ? {}
      : {
          error: scrub(describe(err)),
          // only the frames. the stack starts with the raw message, and the frames hold no id
          stack:
            err instanceof Error
              ? err.stack
                  ?.split('\n')
                  .filter((line) => /^\s+at /.test(line))
                  .join('\n')
              : undefined,
        }),
  }
  process.stdout.write(`${JSON.stringify(line)}\n`)
}

/**
 * Write to the container's log. Never pass anything about an account or a payment
 */
const log = {
  info(message: string) {
    write('info', message)
  },
  warn(message: string) {
    write('warn', message)
  },
  error: logError,
}

/**
 * Write an error to the log. Pass a caught error as the first argument, so `describe` removes the queries and values of a database error
 */
function logError(message: string): void
function logError(err: unknown, message: string): void
function logError(errOrMessage: unknown, message?: string) {
  if (message === undefined) {
    write('error', errOrMessage as string)
  } else {
    write('error', message, errOrMessage)
  }
}

export default log
