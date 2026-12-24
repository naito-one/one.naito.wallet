import type { PGliteInterface } from '@electric-sql/pglite'
import type { MigrationConfig } from 'drizzle-orm/migrator'
import journal from './migrations/meta/_journal.json'

/**
 * Where we record the applied migrations. A table of our own, because a program sharing its PGlite with the SDK may keep its own Drizzle history in the default `drizzle.__drizzle_migrations`
 *
 * `migrationsFolder` is unused, since we pass the migrations themselves
 */
export const MIGRATIONS_TABLE = {
  migrationsFolder: '',
  migrationsSchema: 'drizzle',
  migrationsTable: '__wallet_migrations',
} satisfies MigrationConfig

/**
 * Returns true if the database holds every migration of this release. False after a migration failed, which leaves the database as the last release left it
 */
// we read the journal, so the page doesn't download the migrations
export async function isMigrated(pg: PGliteInterface): Promise<boolean> {
  const table = `${MIGRATIONS_TABLE.migrationsSchema}.${MIGRATIONS_TABLE.migrationsTable}`
  const { rows: found } = await pg.query<{ exists: boolean }>(
    `SELECT to_regclass('${table}') IS NOT NULL AS exists`,
  )
  if (!found[0]?.exists) {
    return false
  }
  const { rows } = await pg.query<{ applied: string | null }>(
    `SELECT max(created_at)::text AS applied FROM ${table}`,
  )
  return Number(rows[0]?.applied ?? 0) >= journal.entries.at(-1)!.when
}
