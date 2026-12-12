import { eq, inArray, sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, ensureListening, subscriber } from '../db/database'
import { accounts, records, walletGrants } from '../db/schema'
import { MAX_CLOCK_SKEW } from '../lib/shared'
import { runSyncStream, SyncOutMessage } from './engine'
import { pgSyncEvents } from './events'
import { storageUsage } from './storage'
import { createDrizzleSyncStore } from './store'
import { userDomain, walletDomain } from './tables/domains'
import { caller, createFixtures, LATER } from './tables/fixtures'
import { TestStream } from './testStream'
import { SyncDomainType, SyncStore } from './types'
// registers every sync table
import './tables'
import { DateTime } from 'luxon'

// runs a sync stream against Postgres, with the real triggers and change notifications
// notifications are only sent on commit, so these fixtures are committed and cleaned up

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Open a stream on the domain `domainId` for `userId`, a wallet unless `domainType` says otherwise
 *
 * @returns The stream and the promise of `runSyncStream`
 */
function open(
  userId: string,
  domainId: string,
  {
    domainType = walletDomain,
    store = createDrizzleSyncStore(),
    cursors,
  }: { domainType?: SyncDomainType; store?: SyncStore; cursors?: string } = {},
) {
  const stream = new TestStream()
  const run = runSyncStream(
    domainType,
    caller(userId),
    { domainType: domainType.name, domainId, cursors },
    stream,
    {
      store,
      events: pgSyncEvents,
      checkCaller: async () => {},
      checkWriter: async () => {},
      storageUsage,
    },
  ).catch(() => {})
  return { stream, run }
}

const sends = (id: string) => (msg: SyncOutMessage) =>
  msg.rows.some((row) => row.id === id)

// a sealed row of a wallet table, newer than every fixture
const sealedRow = (fields: Record<string, unknown>) => ({
  id: crypto.randomUUID(),
  payload: 'AA==',
  cipherSuite: 'suite',
  opTime: LATER.toISOString(),
  deleted: false,
  ...fields,
})

describe('a sync stream', () => {
  it('sends the initial rows of every table of its domain in registry order, each marked initial once', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const account = await fixtures.account(walletId)
      const category = await fixtures.category(walletId)
      const record = await fixtures.record(account.id, category.id)
      const { stream, run } = open(userId, walletId)
      const tables = walletDomain.registrations.map((config) => config.name)

      await stream.until(
        (msg) => msg.initial === true && msg.table === tables.at(-1),
      )

      expect(stream.sent.map((msg) => msg.table)).toEqual(tables)
      expect(stream.sent.every((msg) => msg.initial)).toBe(true)
      const ids = (table: string) =>
        stream.sent
          .filter((msg) => msg.table === table)
          .flatMap((msg) => msg.rows.map((row) => row.id))
      expect(ids('accounts')).toEqual([account.id])
      expect(ids('records')).toEqual([record.id])

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('stores a new account and a record of it sent in the same batch', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const category = await fixtures.category(walletId)
      const { stream, run } = open(userId, walletId)
      const account = sealedRow({ walletId })
      const record = sealedRow({
        accountId: account.id,
        categoryId: category.id,
      })

      await stream.push({
        batch: 'parent-and-child',
        segments: [
          { table: 'accounts', rows: [account] },
          { table: 'records', rows: [record] },
        ],
      })
      const ack = await stream.until((msg) => msg.ack === 'parent-and-child')
      const [stored] = await db
        .select({ accountId: records.accountId })
        .from(records)
        .where(eq(records.id, record.id))

      expect(ack.refused).toBeUndefined()
      expect(stored).toEqual({ accountId: account.id })

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('refuses as aborted a record whose new account is refused in the same batch', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const category = await fixtures.category(walletId)
      const { stream, run } = open(userId, walletId)
      const account = sealedRow({
        walletId,
        opTime: DateTime.utc()
          .plus(MAX_CLOCK_SKEW)
          .plus({ minutes: 1 })
          .toJSDate()
          .toISOString(),
      })
      const record = sealedRow({
        accountId: account.id,
        categoryId: category.id,
      })

      await stream.push({
        batch: 'held-back',
        segments: [
          { table: 'accounts', rows: [account] },
          { table: 'records', rows: [record] },
        ],
      })
      const ack = await stream.until((msg) => msg.ack === 'held-back')

      // the client keeps both rows queued, so the record is sent again with its account
      expect(ack.refused).toEqual([
        {
          table: 'accounts',
          id: account.id,
          error: expect.objectContaining({ code: 'out_of_range' }),
        },
        {
          table: 'records',
          id: record.id,
          error: expect.objectContaining({ code: 'aborted' }),
        },
      ])

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('pushes a change to a grant under each registration of its domain that carries it', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      // a claim is issued by its holder, so the user's stream carries it as held and as issued
      const grant = await fixtures.grant({
        userId,
        walletId,
        grantedBy: userId,
      })
      const { stream, run } = open(userId, userId, { domainType: userDomain })
      // the user's stream sends the wallets last
      await stream.until(
        (msg) => msg.initial === true && msg.table === 'wallets',
      )
      const initial = stream.sent.length

      await db
        .update(walletGrants)
        .set({ opTime: LATER })
        .where(eq(walletGrants.id, grant.id))
      await stream.until(
        (msg) =>
          !msg.initial &&
          msg.table === 'wallet_grants_issued' &&
          sends(grant.id)(msg),
      )

      expect(
        stream.sent.slice(initial).map((msg) => [msg.table, msg.rows.length]),
      ).toEqual([
        ['wallet_grants_held', 1],
        ['wallet_grants_issued', 1],
      ])

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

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
        opTime: DateTime.utc()
          .plus(MAX_CLOCK_SKEW)
          .plus({ minutes: 1 })
          .toJSDate()
          .toISOString(),
      })

      await stream.push({
        batch: 'mixed',
        segments: [{ table: 'accounts', rows: [accepted, notUuid, ahead] }],
      })
      const ack = await stream.until((msg) => msg.ack === 'mixed')
      // a row is only deleted with its wallet, which the fixtures clean up
      const stored = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(inArray(accounts.id, [accepted.id, ahead.id]))
      await stream.push({ batch: 'next', segments: [] })
      await stream.until((msg) => msg.ack === 'next')

      expect(stored).toEqual([{ id: accepted.id }])
      expect(ack.refused).toEqual(
        expect.arrayContaining([
          {
            table: 'accounts',
            id: notUuid.id,
            error: expect.objectContaining({ code: 'invalid_argument' }),
          },
          {
            table: 'accounts',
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

  it('acknowledges a batch with its version of each row it refused for good, and nothing for a row it never stored', async () => {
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
        segments: [{ table: 'accounts', rows: [account(stored.id), added] }],
      })
      const ack = await stream.until((msg) => msg.ack === 'read-only')

      expect(ack.refused).toHaveLength(2)
      expect(ack.kept).toEqual([
        {
          table: 'accounts',
          rows: [
            expect.objectContaining({ id: stored.id, payload: stored.payload }),
          ],
        },
      ])
      expect(stream.closed).toBe(false)

      stream.end()
      await run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('gives a cursor that a row of a transaction still running cannot fall behind, so reconnecting from it sends the row', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      let commit!: () => void
      const committing = new Promise<void>((resolve) => (commit = resolve))
      let written!: (id: string) => void
      const writing = new Promise<string>((resolve) => (written = resolve))
      // stamps the row now, but only commits once the first stream gave its cursor
      const transaction = db.transaction(async (tx) => {
        const { id } = await createFixtures(tx).account(walletId)
        written(id)
        await committing
      })
      const id = await writing

      const first = open(userId, walletId)
      const reply = await first.stream.until(
        (msg) => msg.initial === true && msg.table === 'accounts',
      )
      first.stream.end()
      await first.run
      commit()
      await transaction

      const second = open(userId, walletId, {
        cursors: JSON.stringify({ accounts: reply.cursor }),
      })
      await second.stream.until(sends(id))

      second.stream.end()
      await second.run
    } finally {
      await fixtures.cleanup()
    }
  })

  it('reads a watermark no later than the start of a transaction still running', async () => {
    const store = createDrizzleSyncStore()
    let finish!: () => void
    const finishing = new Promise<void>((resolve) => (finish = resolve))
    let started!: (ms: number) => void
    const starting = new Promise<number>((resolve) => (started = resolve))
    const transaction = db.transaction(async (tx) => {
      // `now()` is when the transaction started, in microseconds
      const { rows } = await tx.execute<{ ms: string }>(
        sql`SELECT extract(epoch FROM now()) * 1000 AS ms`,
      )
      started(Number(rows[0]!.ms))
      await finishing
    })
    const start = await starting

    const watermark = await store.watermark()
    finish()
    await transaction

    expect(watermark.valueOf()).toBeLessThanOrEqual(start)
  })

  it('pushes a row committed after its initial rows were selected', async () => {
    const fixtures = createFixtures()
    try {
      const userId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId, walletId, grantedBy: userId })
      const store = createDrizzleSyncStore()
      let late: Promise<{ id: string }> | undefined
      const { stream, run } = open(userId, walletId, {
        store: {
          ...store,
          async snapshot(fn) {
            const rows = await store.snapshot(fn)
            late = fixtures.account(walletId)
            await late
            return rows
          },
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
