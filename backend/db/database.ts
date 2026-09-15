import { SQLDatabase } from 'encore.dev/storage/sqldb'
import createSubscriber from 'pg-listen'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'
import log from 'encore.dev/log'
import { Changes } from '../sync/types'

const DB = new SQLDatabase('one.naito.wallet', {
  migrations: {
    path: './migrations',
    source: 'drizzle',
  },
})

/**
 * Access to the database with Drizzle ORM
 */
export const db = drizzle(DB.connectionString, { schema })

/**
 * `db` or a transaction opened on it
 */
export type Executor =
  typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0]

// apply migrations on jelastic deploy, where Encore does not run them itself
if (process.env.CLOUD_PROVIDER === 'jelastic') {
  log.info('Migrating database on jelastic with')
  try {
    await migrate(db, {
      migrationsFolder: '/workspace/backend/db/migrations',
    })
    log.info('Finished migrating database')
  } catch (e) {
    log.error('Failed to migrate database')
    log.error(e)
  }
} else {
  log.info(`Ignoring migrations on non-jelastic: ${process.env.CLOUD_PROVIDER}`)
}

/**
 * Listen for notifications on the database with pg-listen
 *
 * Channels are listened to lazily through `ensureListening`, so this module never needs to know the full set of sync tables. Channel names are `{table}_changes`
 */
export const subscriber = createSubscriber<Record<string, Changes>>({
  connectionString: DB.connectionString,
})

const connected = subscriber.connect()
connected.catch(log.error)

const listenedChannels = new Set<string>()

/**
 * Idempotently ensure the subscriber is listening on `channel`, safe to call once per incoming sync stream connection
 */
export async function ensureListening(channel: string) {
  if (listenedChannels.has(channel)) {
    return
  }
  listenedChannels.add(channel)
  await connected
  await subscriber.listenTo(channel)
}

process.on('exit', () => {
  subscriber.close()
})
