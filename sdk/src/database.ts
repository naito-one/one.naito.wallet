// replaces the app's `~/db/database`, since that module runs PGlite in a browser worker
// the SDK passes its own database to every function it exports, so nothing may use this one
import type { PgliteDatabase } from 'drizzle-orm/pglite'
import type * as schema from '~/db/schema'

export type LocalDb = PgliteDatabase<typeof schema>

export const db: LocalDb = new Proxy({} as LocalDb, {
  get() {
    throw new Error(
      "The SDK has no global database: call the function with the transaction of the wallet's `db`",
    )
  },
})
