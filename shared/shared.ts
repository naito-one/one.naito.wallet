import { getTableColumns, SQL, sql } from 'drizzle-orm'
import { PgTable } from 'drizzle-orm/pg-core'

/**
 * The `cipherSuite` new accounts register under, `KDF_KGenE_KGenS` (docs/security-whitepaper.md, Section 4)
 *
 * Here rather than in frontend/app/lib/crypto/account.ts because the server answers a salt lookup for an unknown username with it, so the decoy names the same suite a new account would
 */
export const CURRENT_ACCOUNT_CIPHER_SUITE =
  'scrypt_ml-kem1024-p521-qsf_ml-dsa87-p521-concat'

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
