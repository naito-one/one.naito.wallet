import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'
import { INITDB_PARAMS } from '../app/db/name'
import { dataDirTarball } from './pgliteData'

/**
 * Every server setting and its value
 */
async function settings(pg: PGlite) {
  const { rows } = await pg.query(
    'SELECT name, setting FROM pg_settings ORDER BY name',
  )
  return rows
}

it('builds a new database that PGlite opens without running initdb, with the same settings as initdb gives', async () => {
  const loaded = new PGlite({ loadDataDir: await dataDirTarball() })
  const initialised = new PGlite({ initDbStartParams: INITDB_PARAMS })
  expect(await settings(loaded)).toEqual(await settings(initialised))
  const { rows } = await loaded.query('SHOW wal_segment_size')
  expect(rows).toEqual([{ wal_segment_size: '1MB' }])
  await Promise.all([loaded.close(), initialised.close()])
})
