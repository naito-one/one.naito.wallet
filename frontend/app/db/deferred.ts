import type { PGlite } from '@electric-sql/pglite'

/**
 * Methods of a connection called by Drizzle's PGlite driver
 */
type Queryable = Pick<PGlite, 'query' | 'transaction'>

/**
 * Create a client that runs queries on the current connection, and waits while there is none
 *
 * Lets the app query before the database opened, and keeps one Drizzle instance across reconnections
 *
 * @param connection Get the current connection, or a promise of the next one
 */
export function deferredClient(
  connection: () => Queryable | Promise<Queryable>,
): PGlite {
  return {
    async query(...args: Parameters<Queryable['query']>) {
      return (await connection()).query(...args)
    },
    async transaction(...args: Parameters<Queryable['transaction']>) {
      return (await connection()).transaction(...args)
    },
  } as unknown as PGlite
}
