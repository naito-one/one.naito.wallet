import { sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, ensureListening, subscriber } from '../db/database'
import { runSyncStream, SyncOutMessage } from './engine'
import { createPgSyncEvents } from './events'
import { getSyncTable } from './registry'
import { createDrizzleSyncStore } from './store'
import { accountsSync } from './tables/accounts'
import { holdsRotations } from './tables/access'
import { caller, createFixtures } from './tables/fixtures'
import { TestStream } from './testStream'
import { SyncStore } from './types'

// runs a sync stream against Postgres, with the real triggers and change notifications
// notifications are only sent on commit, so these fixtures are committed and cleaned up

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

const config = () => getSyncTable(accountsSync.name)

/**
 * Open a stream on the accounts of `walletId` for `userId`
 *
 * @returns The stream and the promise of `runSyncStream`
 */
function open(
  userId: string,
  walletId: string,
  store: SyncStore = createDrizzleSyncStore(config()),
) {
  const stream = new TestStream()
  const run = runSyncStream(
    config(),
    caller(userId),
    { table: config().name, domainId: walletId },
    stream,
    {
      store,
      events: createPgSyncEvents(config().channel),
      sessionActive: async () => true,
      holdsRotations: (walletIds, executor) =>
        holdsRotations(caller(userId), walletIds, executor),
    },
  ).catch(() => {})
  return { stream, run }
}

const sends = (id: string) => (msg: SyncOutMessage) =>
  msg.rows.some((row) => row.id === id)

describe('a sync stream', () => {
  it('pushes a row committed after its initial rows were selected', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const store = createDrizzleSyncStore(config())
      let late: Promise<{ id: string }> | undefined
      const { stream, run } = open(userId, walletId, {
        ...store,
        async selectInitial(domainId, filter) {
          const rows = await store.selectInitial(domainId, filter)
          late = fixtures.account(walletId)
          await late
          return rows
        },
      })

      await stream.until((msg) => msg.initial === true)
      const { id } = await late!
      await stream.until(sends(id))

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('ends with an internal error when the notification connection drops, and later streams get live changes again', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const before = open(userId, walletId)
      await before.stream.until((msg) => msg.initial === true)

      // other suites run their own listeners. we listen on a channel of our own, so its LISTEN finds our connection. Encore's proxy hides any application_name
      const probe = `probe_${crypto.randomUUID().replaceAll('-', '')}`
      await ensureListening(probe)
      await db.execute(
        sql`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE query = ${`LISTEN ${probe}`}`,
      )

      const ended = await before.stream.until((msg) => msg.error !== undefined)
      expect(ended.error?.code).toBe('internal')
      await before.run

      const after = open(userId, walletId)
      await after.stream.until((msg) => msg.initial === true)
      const { id } = await fixtures.account(walletId)
      await after.stream.until(sends(id))

      after.stream.end()
      await after.run
    } finally {
      await fixtures.cleanup()
    }
  })
})
