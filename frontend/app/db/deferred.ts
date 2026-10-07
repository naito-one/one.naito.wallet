import type { PGlite } from '@electric-sql/pglite'

/**
 * What a deferred client needs of a connection. These two are everything Drizzle's PGlite driver calls
 */
type Queryable = Pick<PGlite, 'query' | 'transaction'>

/**
 * A client that runs every query on whichever connection it is given at the time, and waits when it is given a promise rather than failing
 *
 * This is what lets the app build and run queries before the local database has finished opening, and keeps the one Drizzle instance valid across the close and reopen a restored tab makes
 *
 * @param connection The connection to run on, or a promise for the next one there will be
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
