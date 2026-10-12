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
  log.info('Migrating database on jelastic')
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
 * Listens for Postgres notifications with pg-listen
 *
 * Channels are named `{table}_changes`. We only listen to a channel once `ensureListening` asks for it, so this module doesn't need the list of sync tables
 */
export const subscriber = createSubscriber<Record<string, Changes>>({
  connectionString: DB.connectionString,
})

const connected = subscriber.connect()
connected.catch(log.error)

const listenedChannels = new Set<string>()

/**
 * Make sure the subscriber listens on `channel`. Safe to call several times, such as once per sync stream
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
