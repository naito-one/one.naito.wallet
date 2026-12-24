import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { pgDump } from '@electric-sql/pglite-tools/pg_dump'
import { expect, it } from 'vitest'
import { PGLITE_BREAKING_VERSION } from './name'
import * as schema from './schema'
import { createTestDatabase } from './testing'
import { importDump } from './upgrade'

it('names the database after the installed PGlite breaking version', async () => {
  const [major, minor] = JSON.parse(
    await readFile(
      new URL(
        '../../node_modules/@electric-sql/pglite/package.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ).version.split('.')
  expect(major === '0' ? `0.${minor}` : major).toBe(PGLITE_BREAKING_VERSION)
})

it('imports a dump of the app database into an empty one without loss', async () => {
  const test = await createTestDatabase()
  await test.db.insert(schema.labels).values({
    walletId: '00000000-0000-4000-8000-000000000001',
    name: 'a',
    color: 'red',
    created: new Date(),
  })
  const dumped = await (await pgDump({ pg: test.pg as never })).text()
  await test.close()

  const imported = await PGlite.create()
  await importDump(imported, dumped)

  // tables, triggers, rows and applied migrations alike
  expect(await (await pgDump({ pg: imported })).text()).toBe(dumped)
  // the dump empties the session's search_path, and the import sets it back
  await expect(
    imported.query(`SELECT current_setting('search_path') AS path`),
  ).resolves.toMatchObject({ rows: [{ path: 'public' }] })
  await imported.close()
})
