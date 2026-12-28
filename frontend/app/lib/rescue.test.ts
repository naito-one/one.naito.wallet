import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { not } from 'drizzle-orm'
import type { MigrationMeta } from 'drizzle-orm/migrator'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { LocalPg } from '~/db/database'
import * as schema from '~/db/schema'
import { moveIntoWalletSchema } from '~/db/legacy'
import legacyMigrations from '~/db/legacyMigrations.json'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { backUp, needsBackup, restoreWallets } from './rescue'

// restoring writes to the app's database, so we point it at the in-memory one
vi.mock('~/db/database', () => ({
  get db() {
    return restored.db
  },
}))

let old: TestDatabase
let restored: TestDatabase

beforeAll(async () => {
  old = await createTestDatabase()
  restored = await createTestDatabase()
  // both demo wallets, created without an account
  const fixture = readFileSync(
    new URL('../db/releaseFixture.sql', import.meta.url),
    'utf8',
  )
  await old.pg.exec(fixture)
  // a column this release added, which a database that failed to migrate lacks
  await old.pg.exec('ALTER TABLE wallet.records DROP COLUMN peer_wallet_id')
})

afterAll(async () => {
  await old.close()
  await restored.close()
})

it('restores from the backup every wallet no account holds, from a database missing a column of this release', async () => {
  const backup = await backUp(old.pg as unknown as LocalPg)
  const files = backup.wallets.map(
    ({ file: { name, type, text } }) => new File([text], name, { type }),
  )

  const count = await restoreWallets(files, backup.unsynced)

  const countRecords = (database: TestDatabase) =>
    database.db
      .select({ id: schema.records.id })
      .from(schema.records)
      .where(not(schema.records.deleted))
      .then((rows) => rows.length)
  expect(count).toBe(2)
  expect(await countRecords(restored)).toBe(await countRecords(old))
})

it('asks for a backup only when the database holds wallets', async () => {
  const empty = await PGlite.create()
  await moveIntoWalletSchema(empty)

  expect(await needsBackup(empty as unknown as LocalPg)).toBe(false)
  expect(await needsBackup(old.pg as unknown as LocalPg)).toBe(true)
  await empty.close()
})

it('skips the backup files of wallets that download again from the account', async () => {
  const backup = await backUp(old.pg as unknown as LocalPg)
  const files = backup.wallets.map(
    ({ file: { name, type, text } }) => new File([text], name, { type }),
  )

  expect(await restoreWallets(files, [])).toBe(0)
})

it('restores a wallet from a database the last release before the wallet schema left', async () => {
  const pg = await PGlite.create()
  // the last release before the tables moved into the `wallet` schema
  await new PgDialect().migrate(
    (legacyMigrations as MigrationMeta[]).slice(0, 5),
    // @ts-ignore `session` exists on `db._`, but its typings miss it
    drizzle(pg)._.session,
    'legacy',
  )
  const walletId = '00000000-0000-4000-8000-000000000001'
  await pg.exec(`
    INSERT INTO wallets (id, name, currency, id_key, created)
    VALUES ('${walletId}', 'Old', 'CHF', '\\x${'00'.repeat(32)}', now());
    INSERT INTO accounts (id, wallet_id, name, color, currency, created)
    VALUES ('00000000-0000-4000-8000-000000000002', '${walletId}', 'Cash', 'red', 'CHF', now());
    INSERT INTO categories (id, wallet_id, name, color, icon)
    VALUES ('00000000-0000-4000-8000-000000000003', '${walletId}', 'Food', 'red', 'food');
    INSERT INTO records (account_id, category_id, value, datetime, created)
    VALUES ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003', -12.5, now(), now());
  `)

  await moveIntoWalletSchema(pg)
  const backup = await backUp(pg as unknown as LocalPg)
  await pg.close()
  await restored.truncate()
  const files = backup.wallets.map(
    ({ file: { name, type, text } }) => new File([text], name, { type }),
  )

  expect(await restoreWallets(files, backup.unsynced)).toBe(1)
  const records = await restored.db
    .select({ value: schema.records.value })
    .from(schema.records)
  expect(records.map((record) => Number(record.value))).toEqual([-12.5])
})
