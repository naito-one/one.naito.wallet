import { inArray, sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, ensureListening, subscriber } from '../db/database'
import { accounts } from '../db/schema'
import { MAX_CLOCK_SKEW } from '../lib/shared'
import { runSyncStream, SyncOutMessage } from './engine'
import { createPgSyncEvents } from './events'
import { getSyncTable } from './registry'
import { createDrizzleSyncStore } from './store'
import { accountsSync } from './tables/accounts'
import { heldRotations } from './tables/access'
import { caller, createFixtures, LATER } from './tables/fixtures'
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
      heldRotations: (walletIds, executor) =>
        heldRotations(caller(userId), walletIds, executor),
    },
  ).catch(() => {})
  return { stream, run }
}

const sends = (id: string) => (msg: SyncOutMessage) =>
  msg.rows.some((row) => row.id === id)

describe('a sync stream', () => {
  it('acknowledges a batch with the rows it refused and why, stores the others, and stays open', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const { stream, run } = open(userId, walletId)
      await stream.until((msg) => msg.initial === true)
      const account = (fields: Record<string, unknown>) => ({
        id: crypto.randomUUID(),
        walletId,
        payload: 'AA==',
        cipherSuite: 'suite',
        opTime: LATER.toISOString(),
        deleted: false,
        ...fields,
      })
      const accepted = account({})
      const notUuid = account({ id: 'not-a-uuid' })
      const ahead = account({
        opTime: new Date(Date.now() + MAX_CLOCK_SKEW + 60 * 1000).toISOString(),
      })

      await stream.push({ batch: 'mixed', rows: [accepted, notUuid, ahead] })
      const ack = await stream.until((msg) => msg.ack === 'mixed')
      // a row is only deleted with its wallet, which the fixtures clean up
      const stored = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(inArray(accounts.id, [accepted.id, ahead.id]))
      await stream.push({ batch: 'next', rows: [] })
      await stream.until((msg) => msg.ack === 'next')

      expect(stored).toEqual([{ id: accepted.id }])
      expect(ack.refused).toEqual(
        expect.arrayContaining([
          {
            id: notUuid.id,
            error: expect.objectContaining({ code: 'invalid_argument' }),
          },
          {
            id: ahead.id,
            error: expect.objectContaining({ code: 'out_of_range' }),
          },
        ]),
      )
      expect(ack.refused).toHaveLength(2)
      expect(stream.closed).toBe(false)

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('pushes its version of each row it refused for good after the acknowledgement, and nothing for a row it never stored', async () => {
    const fixtures = createFixtures()
    try {
      const ownerId = await fixtures.user()
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
      await fixtures.grant({
        userId,
        walletId,
        grantedBy: ownerId,
        accessLevel: 'read',
      })
      const stored = await fixtures.account(walletId)
      const { stream, run } = open(userId, walletId)
      await stream.until((msg) => msg.initial === true)
      const account = (id: string) => ({
        id,
        walletId,
        payload: 'AQ==',
        cipherSuite: 'suite',
        opTime: LATER.toISOString(),
        deleted: false,
      })
      const added = account(crypto.randomUUID())

      await stream.push({
        batch: 'read-only',
        rows: [account(stored.id), added],
      })
      const pushed = await stream.until(
        (msg) => !msg.initial && sends(stored.id)(msg),
      )
      await stream.push({ batch: 'next', rows: [] })
      await stream.until((msg) => msg.ack === 'next')

      const ack = stream.sent.findIndex((msg) => msg.ack === 'read-only')
      expect(stream.sent[ack]!.refused).toHaveLength(2)
      expect(stream.sent.indexOf(pushed)).toBeGreaterThan(ack)
      expect(pushed.rows).toEqual([
        expect.objectContaining({ id: stored.id, payload: stored.payload }),
      ])
      expect(stream.sent.some(sends(added.id))).toBe(false)
      expect(stream.closed).toBe(false)

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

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
