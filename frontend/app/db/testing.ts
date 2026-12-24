// in-memory database for the test suites, with the app's migrations and triggers applied
// only imported from tests

import { PGlite } from '@electric-sql/pglite'
import { live, type PGliteWithLive } from '@electric-sql/pglite/live'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from './migrate'
import * as schema from './schema'
import type { LocalDb } from './database'

export interface TestDatabase {
  pg: PGliteWithLive
  db: LocalDb
  /**
   * Quoted names of every table
   */
  tables: string[]
  /**
   * Empty every table without firing row triggers, so `sync_outbox` stays empty
   */
  truncate(): Promise<void>
  /**
   * Returns true if every table is empty
   */
  empty(): Promise<boolean>
  close(): Promise<void>
}

/**
 * A migrated in-memory database
 *
 * Takes about 1.5 seconds. Create one per suite and `truncate` it between tests
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const pg = (await PGlite.create({
    extensions: { live },
  })) as unknown as PGliteWithLive
  const db = drizzle(pg as unknown as PGlite, { schema })
  await migrate(db)

  const { rows } = await pg.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'wallet'`,
  )
  const tables = rows.map((row) => `wallet."${row.tablename}"`)

  return {
    pg,
    db,
    tables,
    async truncate() {
      await pg.exec(`TRUNCATE ${tables.join(', ')}`)
    },
    async empty() {
      const { rows } = await pg.query<{ count: number }>(
        tables
          .map((table) => `SELECT count(*)::int FROM ${table}`)
          .join(' UNION ALL '),
      )
      return rows.every((row) => row.count === 0)
    },
    async close() {
      await pg.close()
    },
  }
}
