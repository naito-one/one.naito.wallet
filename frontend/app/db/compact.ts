import type { PGlite } from '@electric-sql/pglite'

/**
 * Drop the template databases Postgres creates with every new database
 *
 * We never create a database, so they are never used, and they take about a third of what the app loads from IndexedDB at boot
 */
export async function dropTemplateDatabases(pg: PGlite) {
  const { rows } = await pg.query<{ datname: string }>(
    `SELECT datname FROM pg_database WHERE datname IN ('template0', 'template1')`,
  )
  for (const { datname } of rows) {
    // Postgres refuses to drop a template. one statement each, because `DROP DATABASE` can't run in a transaction
    await pg.query(
      `UPDATE pg_database SET datistemplate = false WHERE datname = '${datname}'`,
    )
    await pg.query(`DROP DATABASE ${datname}`)
  }
}
