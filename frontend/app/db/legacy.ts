import type { PGliteInterface } from '@electric-sql/pglite'
import type { MigrationMeta } from 'drizzle-orm/migrator'
import type { LegacySet } from './migrate'

/**
 * Every set of migrations a compaction replaced, oldest first. See "Compacting the local migrations" in docs/development/database.md
 */
// each set is downloaded only by a device whose database still records it
export const LEGACY_SETS: LegacySet[] = [
  {
    table: '__drizzle_migrations',
    through: 1798060542614,
    load: async () =>
      (await import('./legacyMigrations.json')).default as MigrationMeta[],
  },
]

/**
 * Move the tables of a database from before the `wallet` schema into it, without migrating them, so the backup can read them
 */
export async function moveIntoWalletSchema(pg: PGliteInterface) {
  await pg.exec(`
    DO $$
    DECLARE moved text;
    BEGIN
      IF to_regnamespace('wallet') IS NULL THEN
        CREATE SCHEMA wallet;
        FOR moved IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
          EXECUTE format('ALTER TABLE public.%I SET SCHEMA wallet', moved);
        END LOOP;
      END IF;
    END $$
  `)
}
