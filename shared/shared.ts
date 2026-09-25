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
 * Maps each column to `excluded.<column>`, Postgres's upsert idiom for "use the value from the row that would have been inserted"
 *
 * @param columns Columns to include, defaults to every column on `table`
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
 * In bytes, PRG(32) (docs/security-whitepaper.md, Section 5.2)
 */
export const SALT_LENGTH = 32

/**
 * How far ahead of a clock a date a client sends may be, in ms. The server applies it to an incoming `op_time` (docs/security-whitepaper.md, Section 6.2), and both sides apply it to a grant's `granted_at` (docs/security-whitepaper.md, Section 8.1)
 */
export const MAX_CLOCK_SKEW = 5 * 60 * 1000
