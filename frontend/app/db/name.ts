// its own module, so the worker doesn't import the main thread's `database.ts`
/**
 * Name of the local database in IndexedDB. Also the id of the tabs' leader election
 */
export const DB_NAME = 'one.naito.wallet'
