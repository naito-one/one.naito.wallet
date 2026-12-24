import { readFileSync, writeFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pgDump } from '@electric-sql/pglite-tools/pg_dump'
import type { MigrationMeta } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/pglite'
import { DateTime } from 'luxon'
import { afterEach, expect, it } from 'vitest'
import { businessWallet } from '~/lib/demo/business'
import { personalWallet } from '~/lib/demo/personal'
import { oneNaitoWalletFormat } from '~/lib/import/one.naito.wallet'
import { importWallet } from '~/lib/wallet'
import { migrate, migrateThrough } from './migrate'
import migrations from './migrations/export.json'
import * as schema from './schema'

// the rows of both demo wallets, as the last release stored them. `pnpm db:release-fixture` writes it again at every release
const FIXTURE = new URL('./releaseFixture.sql', import.meta.url)

const opened: PGlite[] = []
afterEach(async () => {
  await Promise.all(opened.splice(0).map((pg) => pg.close()))
})

async function database() {
  const pg = await PGlite.create()
  opened.push(pg)
  return { pg, db: drizzle(pg, { schema }) }
}

/**
 * Get the row count of every table of the `wallet` schema
 */
async function rowCounts(pg: PGlite) {
  const { rows } = await pg.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'wallet' ORDER BY tablename`,
  )
  const counts: Record<string, number> = {}
  for (const { tablename } of rows) {
    const result = await pg.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM wallet."${tablename}"`,
    )
    counts[tablename] = result.rows[0]!.count
  }
  return counts
}

it('migrates the data of the last release without losing a row', async () => {
  const text = readFileSync(FIXTURE, 'utf8')
  const through = Number(/^-- through: (\d+)/.exec(text)![1])
  const { pg, db } = await database()
  await migrateThrough(db, through)
  await pg.exec(text)
  const before = await rowCounts(pg)

  await migrate(db)

  const after = await rowCounts(pg)
  for (const [table, count] of Object.entries(before)) {
    // a row added by the migrations is fine, a row lost isn't
    expect(after[table] ?? 0, table).toBeGreaterThanOrEqual(count)
  }
})

it.runIf(process.env.WRITE_RELEASE_FIXTURE)(
  'writes the release fixture',
  async () => {
    const { pg, db } = await database()
    await migrate(db)
    const end = DateTime.fromISO('2026-12-01')
    for (const file of [
      personalWallet({ start: end.minus({ months: 3 }), end }),
      businessWallet({ start: end.minus({ months: 3 }), end }),
    ]) {
      const detection = oneNaitoWalletFormat.detect({
        text: '',
        json: file,
        sqlite: null,
      })!
      await db.transaction((tx) =>
        importWallet(tx, detection, {
          name: detection.wallet.name!,
          currency: detection.wallet.currency!,
          decimals: 2,
        }),
      )
    }
    const dump = await pgDump({
      pg,
      args: [
        '--data-only',
        '--column-inserts',
        '--disable-triggers',
        '--schema=wallet',
      ],
    })
    const through = (migrations as MigrationMeta[]).at(-1)!.folderMillis
    writeFileSync(FIXTURE, `-- through: ${through}\n${await dump.text()}`)
  },
)
