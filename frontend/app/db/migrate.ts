import { sql } from 'drizzle-orm'
import type { MigrationMeta } from 'drizzle-orm/migrator'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import type { PgliteDatabase } from 'drizzle-orm/pglite'
import { MIGRATIONS_TABLE } from './migrated'
import migrations from './migrations/export.json'

/**
 * A frozen set of migrations, which a compaction replaced with the set after it
 */
export interface LegacySet {
  /**
   * Table in the `drizzle` schema where the set recorded its applied migrations
   */
  table: string
  /**
   * `folderMillis` of the last migration of the next set that ends with the same schema as this set
   */
  through: number
  load: () => Promise<MigrationMeta[]>
}

// `session` exists on `db._`, but its typings miss it
function sessionOf(db: PgliteDatabase<any>) {
  return (db as unknown as { _: { session: any } })._.session
}

/**
 * Apply the current migrations
 */
export async function migrate(db: PgliteDatabase<any>): Promise<void> {
  await new PgDialect().migrate(
    migrations as MigrationMeta[],
    sessionOf(db),
    MIGRATIONS_TABLE,
  )
}

/**
 * Apply the current migrations up to the one created at `folderMillis`, the way an older release left the database
 */
export async function migrateThrough(
  db: PgliteDatabase<any>,
  folderMillis: number,
): Promise<void> {
  await new PgDialect().migrate(
    (migrations as MigrationMeta[]).filter(
      (migration) => migration.folderMillis <= folderMillis,
    ),
    sessionOf(db),
    MIGRATIONS_TABLE,
  )
}

/**
 * Bring a database migrated by a legacy set to the end of that set, record the migrations of the next set its end state equals as applied, and repeat until the current set, then apply the current migrations
 *
 * Only the app calls this, on its own database. Every step can run again, so a boot that stops halfway finishes the next time
 *
 * @param legacy The legacy sets, oldest first. Only the app knows them, so the SDK doesn't bundle them
 */
export async function migrateFromLegacy(
  db: PgliteDatabase<any>,
  legacy: LegacySet[],
): Promise<void> {
  for (const [index, set] of legacy.entries()) {
    if (!(await hasTable(db, set.table))) {
      continue
    }
    await new PgDialect().migrate(await set.load(), sessionOf(db), {
      ...MIGRATIONS_TABLE,
      migrationsTable: set.table,
    })
    const next = legacy[index + 1]
    const nextMigrations = next
      ? await next.load()
      : (migrations as MigrationMeta[])
    await db.transaction(async (tx) => {
      const table = sql`${sql.identifier(MIGRATIONS_TABLE.migrationsSchema)}.${sql.identifier(next?.table ?? MIGRATIONS_TABLE.migrationsTable)}`
      // the same table `PgDialect.migrate` creates
      await tx.execute(
        sql`CREATE TABLE IF NOT EXISTS ${table} (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)`,
      )
      for (const migration of nextMigrations) {
        if (migration.folderMillis <= set.through) {
          await tx.execute(
            sql`INSERT INTO ${table} (hash, created_at) VALUES (${migration.hash}, ${migration.folderMillis})`,
          )
        }
      }
      await tx.execute(
        sql`DROP TABLE ${sql.identifier(MIGRATIONS_TABLE.migrationsSchema)}.${sql.identifier(set.table)}`,
      )
    })
  }
  await migrate(db)
}

async function hasTable(db: PgliteDatabase<any>, table: string) {
  const { rows } = await db.execute<{ found: string | null }>(
    sql`SELECT to_regclass(${`${MIGRATIONS_TABLE.migrationsSchema}.${table}`})::text AS found`,
  )
  return Boolean(rows[0]?.found)
}
