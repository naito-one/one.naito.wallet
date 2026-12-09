import { SQLDatabase } from 'encore.dev/storage/sqldb'
import createSubscriber from 'pg-listen'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'
import log from '../lib/log'
import { Changes } from '../sync/types'
import { Duration } from 'luxon'
import { isMainThread } from 'node:worker_threads'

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

// a Docker image built by `encore build docker` doesn't run migrations itself. Encore loads every module again in each worker thread, so only the main thread migrates
if (process.env.RUN_MIGRATIONS === 'true' && isMainThread) {
  try {
    await migrate(db, {
      migrationsFolder: '/workspace/backend/db/migrations',
    })
    log.info('Finished migrating database')
  } catch (e) {
    // with the wrong schema every request fails. Exiting means the container never turns healthy, so a rolling update keeps the old one
    log.error(e, 'Failed to migrate database')
    process.exit(1)
  }
}

/**
 * Listens for Postgres notifications with pg-listen
 *
 * Channels are named `{table}_changes`. We only listen to a channel once `ensureListening` asks for it, so this module doesn't need the list of sync tables
 */
export const subscriber = createSubscriber<Record<string, Changes>>(
  {
    connectionString: DB.connectionString,
    // a query on a connection that silently died never answers. the timeout makes the paranoid check fail instead
    query_timeout: Duration.fromObject({ seconds: 10 }).toMillis(),
  },
  {
    // we notice a dead connection within 40 s. the watermarks stop with the changes, so no client's cursor passes a change lost meanwhile
    paranoidChecking: Duration.fromObject({ seconds: 30 }).toMillis(),
    // pg-listen stops reconnecting after `retryTimeout` ms. 0 means it never stops
    retryTimeout: 0,
    retryInterval: (attempt) =>
      Math.min(
        500 * 2 ** attempt,
        Duration.fromObject({ seconds: 10 }).toMillis(),
      ),
  },
)

/**
 * Handlers we call when notifications may have been missed, such as while the listener connection was down
 */
export const lostNotificationHandlers = new Set<() => void>()

// settles once the subscriber is connected. After a reconnection, it settles once every channel is listened to again
let ready = subscriber.connect()
ready.catch((err) =>
  log.error(err, 'Failed to connect the notification listener'),
)
// settles `ready` after a reconnection. Unset while connected
let reconnected: (() => void) | undefined

// the LISTEN of each channel. Streams opened during a LISTEN wait for the same promise
const listening = new Map<string, Promise<void>>()

function notificationsLost() {
  for (const handler of lostNotificationHandlers) {
    handler()
  }
}

subscriber.events.on('reconnect', () => {
  if (reconnected) {
    return
  }
  ready = new Promise((resolve) => (reconnected = resolve))
  notificationsLost()
})

subscriber.events.on('connected', () => {
  reconnected?.()
  reconnected = undefined
})

// pg-listen emits `error` when it can't parse a notification, or can't listen again after reconnecting
// we forget every channel, so the next streams send LISTEN again
subscriber.events.on('error', (err) => {
  log.error(err, 'The notification listener failed')
  listening.clear()
  Promise.resolve(subscriber.unlistenAll()).catch(() => {})
  reconnected?.()
  reconnected = undefined
  notificationsLost()
})

/**
 * Make sure the subscriber listens on `channel`. Safe to call several times, such as once per sync stream
 *
 * While the listener reconnects, we wait until it listens again
 */
export async function ensureListening(channel: string) {
  await ready
  let listened = listening.get(channel)
  if (!listened) {
    const attempt: Promise<void> = Promise.resolve(
      subscriber.listenTo(channel),
    ).then(
      () => {},
      async (err) => {
        // a newer attempt may have replaced this one after an `error` cleared the map
        if (listening.get(channel) === attempt) {
          listening.delete(channel)
          // pg-listen marks the channel as listened before sending LISTEN, so it would skip our next attempt
          await Promise.resolve(subscriber.unlisten(channel)).catch(() => {})
        }
        throw err
      },
    )
    listening.set(channel, attempt)
    listened = attempt
  }
  await listened
}

process.on('exit', () => {
  subscriber.close()
})
