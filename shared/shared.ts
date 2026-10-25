import { getTableColumns, SQL, sql } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'

/**
 * Wait `ms` milliseconds then resolve
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Build the `set` object for Drizzle's `.onConflictDoUpdate({ target, set })`
 *
 * Each column is set to `excluded.<column>`. In an upsert, that is the value from the row we tried to insert
 *
 * @param columns Columns to include. Defaults to every column of `table`
 */
export const buildConflictUpdateColumns = <
  T extends PgTable,
  Q extends keyof T['_']['columns'],
>(
  table: T,
  columns?: Q[],
) => {
  const cls = getTableColumns(table)

  const all = columns ? columns : (Object.keys(cls) as Q[])

  return all.reduce(
    (acc, column) => {
      const colName = cls[column]!.name
      acc[column] = sql.raw(`excluded.${colName}`)

      return acc
    },
    {} as Record<Q, SQL>,
  )
}

/**
 * Length of a user's salt in bytes (docs/security-whitepaper.md, Section 5.2)
 */
export const SALT_LENGTH = 32

/**
 * How far in the future a date sent by a client may be, in ms
 *
 * The server checks it on an incoming `op_time` (docs/security-whitepaper.md, Section 6.2). Both sides check it on a grant's `granted_at` (docs/security-whitepaper.md, Section 8.1)
 */
export const MAX_CLOCK_SKEW = 5 * 60 * 1000

/**
 * Codes the server refuses a row with when it will never accept that version of the row
 *
 * The client deletes the row and the server sends its own version back. A row refused with another code, such as `unavailable` or `out_of_range`, stays queued
 */
export const FINAL_REFUSALS: ReadonlyArray<string> = [
  'permission_denied',
  'invalid_argument',
]

/**
 * Errors the frontend shows the user, each translated under `errors.<key>` in its locale files
 *
 * The backend sends one as `details.i18n` of an `APIError`. Only errors a user can cause get one, so a bug shows a generic message
 */
export const ERROR_KEYS = [
  'usernameTaken',
  'wrongCredentials',
  'userNotFound',
  'rotationHeldElsewhere',
  'wrongPassword',
  'greetingIntroducesYou',
  'greetingKeysMismatch',
  'publishedKeysInvalid',
  'peerKeysChanged',
  'network',
  'unknown',
] as const

export type ErrorKey = (typeof ERROR_KEYS)[number]
