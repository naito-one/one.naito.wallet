import { PGlite } from '@electric-sql/pglite'
import { pgDump } from '@electric-sql/pglite-tools/pg_dump'
import type { MigrationMeta } from 'drizzle-orm/migrator'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import { afterEach, expect, it } from 'vitest'
import legacyMigrations from './legacyMigrations.json'
import { LEGACY_SETS } from './legacy'
import { migrate, migrateFromLegacy } from './migrate'

const opened: PGlite[] = []
afterEach(async () => {
  await Promise.all(opened.splice(0).map((pg) => pg.close()))
})

async function database() {
  const pg = await PGlite.create()
  opened.push(pg)
  return { pg, db: drizzle(pg) }
}

/**
 * A database migrated by the legacy set as far as `count` migrations, the way a device running an older release left it
 */
async function legacyDatabase(count = legacyMigrations.length) {
  const created = await database()
  await new PgDialect().migrate(
    (legacyMigrations as MigrationMeta[]).slice(0, count),
    // @ts-ignore `session` exists on `db._`, but its typings miss it
    created.db._.session,
    'legacy',
  )
  return created
}

/**
 * The lines of the schema's dump, sorted. A column a migration added comes last in its table, but first where the schema declares it, so we leave out the order
 */
async function schemaOf(pg: PGlite): Promise<string[]> {
  const dumped = await (await pgDump({ pg, args: ['--schema-only'] })).text()
  return dumped
    .split('\n')
    .map((line) => line.replace(/,$/, ''))
    .sort()
}

it('gives a database migrated by the legacy set the schema of a new one', async () => {
  const fresh = await database()
  await migrate(fresh.db)
  const legacy = await legacyDatabase()
  await migrateFromLegacy(legacy.db, LEGACY_SETS)

  expect(await schemaOf(legacy.pg)).toEqual(await schemaOf(fresh.pg))
})

it('keeps every row of a database an older release left behind', async () => {
  // the last release before the tables moved into the `wallet` schema
  const { pg, db } = await legacyDatabase(5)
  await pg.exec(`
    INSERT INTO accounts (id, wallet_id, name, color, currency, created)
    VALUES ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Cash', 'red', 'CHF', now());
    INSERT INTO sync_cursors (stream, synced_at, caught_up) VALUES ('accounts/w', now(), true);
  `)

  await migrateFromLegacy(db, LEGACY_SETS)

  const { rows } = await pg.query(`
    SELECT
      (SELECT name FROM wallet.accounts) AS account,
      (SELECT count(*)::int FROM wallet.sync_outbox WHERE table_name = 'accounts') AS queued,
      (SELECT stream FROM wallet.sync_cursors) AS cursor
  `)
  expect(rows).toEqual([{ account: 'Cash', queued: 1, cursor: 'accounts/w' }])
})

it('brings a database through every legacy set in order', async () => {
  const fresh = await database()
  await migrate(fresh.db)
  // a made-up older set: the first five legacy migrations. The legacy set continues from it
  const older = (legacyMigrations as MigrationMeta[]).slice(0, 5)
  const { pg, db } = await database()
  await new PgDialect().migrate(
    older,
    // @ts-ignore `session` exists on `db._`, but its typings miss it
    db._.session,
    {
      migrationsFolder: '',
      migrationsSchema: 'drizzle',
      migrationsTable: '__older',
    },
  )

  await migrateFromLegacy(db, [
    {
      table: '__older',
      through: older.at(-1)!.folderMillis,
      load: async () => older,
    },
    ...LEGACY_SETS,
  ])

  expect(await schemaOf(pg)).toEqual(await schemaOf(fresh.pg))
})

it('changes nothing when it runs again on a database it already moved off the legacy set', async () => {
  const fresh = await database()
  await migrate(fresh.db)
  const legacy = await legacyDatabase()
  await migrateFromLegacy(legacy.db, LEGACY_SETS)

  await migrateFromLegacy(legacy.db, LEGACY_SETS)

  expect(await schemaOf(legacy.pg)).toEqual(await schemaOf(fresh.pg))
})

it("leaves a host program's own tables and Drizzle history alone", async () => {
  const { pg, db } = await database()
  await pg.exec(`
    CREATE TABLE accounts (id int PRIMARY KEY, owner text);
    INSERT INTO accounts VALUES (1, 'host');
    CREATE SCHEMA drizzle;
    CREATE TABLE drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint);
    INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ('host', 1);
  `)

  await migrate(db)

  const { rows } = await pg.query(`
    SELECT
      (SELECT owner FROM public.accounts) AS owner,
      (SELECT hash FROM drizzle.__drizzle_migrations) AS hash,
      to_regclass('wallet.accounts')::text AS wallet
  `)
  expect(rows).toEqual([
    { owner: 'host', hash: 'host', wallet: 'wallet.accounts' },
  ])
})
