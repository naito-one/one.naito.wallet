/**
 * The local database, in IndexedDB, and the id the tabs run their leader election under
 */
// its own module, so the worker can name the database without importing the main thread's `database.ts`
export const DB_NAME = 'one.naito.wallet'
