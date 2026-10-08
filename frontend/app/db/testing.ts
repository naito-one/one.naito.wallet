// in-memory database for the test suites, with the app's own migrations applied, so the triggers the code relies on are exercised rather than stubbed
// only ever imported from a `*.test.ts`, never from the app

import { PGlite } from '@electric-sql/pglite'
import { live, type PGliteWithLive } from '@electric-sql/pglite/live'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import migrations from './migrations/export.json'
import * as schema from './schema'
import type { LocalDb } from './database'

export interface TestDatabase {
  pg: PGliteWithLive
  db: LocalDb
  /**
   * Every table of the schema, quoted, in no particular order
   */
  tables: string[]
  /**
   * Empty every table without firing a row trigger, so nothing is left queued in `sync_outbox`
   */
  truncate(): Promise<void>
  /**
   * Whether every table is empty, which a suite asserts before each test so a write that landed late cannot make the next one pass or fail by accident
   */
  empty(): Promise<boolean>
  close(): Promise<void>
}

/**
 * A migrated in-memory database
 *
 * Creating one runs `initdb`, which takes about 1.5 seconds, so a suite creates one in `beforeAll` and calls `truncate` between tests rather than creating one per test
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const pg = (await PGlite.create({
    extensions: { live },
  })) as unknown as PGliteWithLive
  const db = drizzle(pg as unknown as PGlite, { schema })
  // @ts-ignore same as app/db/database.ts
  await new PgDialect().migrate(migrations, db._.session, 'test')

  const { rows } = await pg.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  )
  const tables = rows.map((row) => `"${row.tablename}"`)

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
