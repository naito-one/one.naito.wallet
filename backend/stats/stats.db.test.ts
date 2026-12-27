import { and, eq, gte, lt } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { afterAll, describe, expect, it } from 'vitest'
import { db, subscriber, type Executor } from '../db/database'
import {
  statsActive,
  statsFailures,
  statsRequests,
  statsStarts,
} from '../db/schema'
import { PayrexxError } from '../deposits/payrexx'
import { createFixtures } from '../sync/tables/fixtures'
import {
  countFailure,
  findActivity,
  flushStats,
  recordActive,
  recordRequest,
  recordStart,
  reportFailure,
} from './stats.service'

// every test counts in its own day of 2001, so no two tests share a row, and no real traffic lands in one
const day = (n: number) => DateTime.utc(2001, 1, n)
const at = (n: number, hour: number, minute = 0) =>
  day(n).set({ hour, minute }).toMillis()

const failing = {
  transaction: () => Promise.reject(new Error('Postgres is down')),
} as unknown as Executor

afterAll(async () => {
  const end = DateTime.utc(2002, 1, 1)
  await db.delete(statsRequests).where(lt(statsRequests.hour, end.toJSDate()))
  await db.delete(statsStarts).where(lt(statsStarts.hour, end.toJSDate()))
  await db.delete(statsActive).where(lt(statsActive.hour, end.toJSDate()))
  await db.delete(statsFailures).where(lt(statsFailures.day, end.toISODate()!))
  await subscriber.close()
})

/**
 * Get the request totals stored for day `n` of 2001, by hour and status
 */
async function requestsOn(n: number) {
  const rows = await db
    .select()
    .from(statsRequests)
    .where(
      and(
        gte(statsRequests.hour, day(n).toJSDate()),
        lt(statsRequests.hour, day(n + 1).toJSDate()),
      ),
    )
    .orderBy(statsRequests.hour, statsRequests.status)
  return rows.map(({ hour, status, count }) => ({
    hour: hour.getUTCHours(),
    status,
    count,
  }))
}

/**
 * Get the failures stored for day `n` of 2001
 */
async function failuresOn(n: number) {
  return db
    .select({
      source: statsFailures.source,
      status: statsFailures.status,
      count: statsFailures.count,
    })
    .from(statsFailures)
    .where(eq(statsFailures.day, day(n).toISODate()!))
    .orderBy(statsFailures.source, statsFailures.status)
}

/**
 * Get the active sessions and accounts stored for day `n` of 2001, by hour
 */
async function activeOn(n: number) {
  const rows = await db
    .select()
    .from(statsActive)
    .where(
      and(
        gte(statsActive.hour, day(n).toJSDate()),
        lt(statsActive.hour, day(n + 1).toJSDate()),
      ),
    )
    .orderBy(statsActive.hour)
  return rows.map(({ hour, sessions, accounts }) => ({
    hour: hour.getUTCHours(),
    sessions,
    accounts,
  }))
}

/**
 * Get the starts of the app stored for day `n` of 2001, by hour and source
 */
async function startsOn(n: number) {
  const rows = await db
    .select()
    .from(statsStarts)
    .where(
      and(
        gte(statsStarts.hour, day(n).toJSDate()),
        lt(statsStarts.hour, day(n + 1).toJSDate()),
      ),
    )
    .orderBy(statsStarts.hour, statsStarts.source)
  return rows.map(({ hour, source, count }) => ({
    hour: hour.getUTCHours(),
    source,
    count,
  }))
}

describe('flushStats', () => {
  it('totals requests per hour and status, and the failed ones per day and endpoint', async () => {
    recordRequest('wallets.find', 200, undefined, at(1, 10, 15))
    recordRequest('wallets.find', 200, undefined, at(1, 10, 40))
    recordRequest('wallets.find', 404, undefined, at(1, 10, 50))
    recordRequest('users.signup', 200, undefined, at(1, 11, 5))
    recordRequest('wallets.find', 404, undefined, at(1, 11, 6))

    await flushStats(db, at(1, 11, 7))

    expect(await requestsOn(1)).toEqual([
      { hour: 10, status: 200, count: 2 },
      { hour: 10, status: 404, count: 1 },
      { hour: 11, status: 200, count: 1 },
      { hour: 11, status: 404, count: 1 },
    ])
    expect(await failuresOn(1)).toEqual([
      { source: 'wallets.find', status: 404, count: 2 },
    ])
  })

  it('adds what it counted since to the totals an earlier flush wrote', async () => {
    recordRequest('wallets.find', 500, undefined, at(2, 10))
    await flushStats(db, at(2, 10, 1))
    recordRequest('wallets.find', 500, undefined, at(2, 10, 2))
    await flushStats(db, at(2, 10, 3))

    expect(await requestsOn(2)).toEqual([{ hour: 10, status: 500, count: 2 }])
    expect(await failuresOn(2)).toEqual([
      { source: 'wallets.find', status: 500, count: 2 },
    ])
  })

  it('keeps what a failed flush could not write for the next one', async () => {
    recordRequest('wallets.find', 200, undefined, at(3, 10))
    recordActive('session', 'account', at(3, 10))

    await expect(flushStats(failing, at(3, 11))).rejects.toThrow()
    await flushStats(db, at(3, 11))

    expect(await requestsOn(3)).toEqual([{ hour: 10, status: 200, count: 1 }])
    expect(await activeOn(3)).toEqual([{ hour: 10, sessions: 1, accounts: 1 }])
  })

  it('totals the starts of the app per hour and source, over several flushes and a failed one', async () => {
    recordStart('browser', at(7, 10, 1))
    recordStart('native', at(7, 10, 2))
    await flushStats(db, at(7, 10, 3))
    recordStart('browser', at(7, 10, 4))
    recordStart('native', at(7, 11, 1))
    await expect(flushStats(failing, at(7, 11, 2))).rejects.toThrow()
    await flushStats(db, at(7, 11, 3))

    expect(await startsOn(7)).toEqual([
      { hour: 10, source: 'browser', count: 2 },
      { hour: 10, source: 'native', count: 1 },
      { hour: 11, source: 'native', count: 1 },
    ])
  })

  it('counts a failure outside a request under the status of the provider that refused it, or 0', async () => {
    reportFailure(
      'Failed to charge a renewal',
      new PayrexxError('Payrexx answered 503', 503),
      at(4, 10),
    )
    countFailure(
      'Bitcoin confirmed on an unknown invoice',
      undefined,
      at(4, 10),
    )

    await flushStats(db, at(4, 10, 1))

    expect(await failuresOn(4)).toEqual([
      {
        source: 'Bitcoin confirmed on an unknown invoice',
        status: 0,
        count: 1,
      },
      { source: 'Failed to charge a renewal', status: 503, count: 1 },
    ])
  })

  it('counts each session and account once per hour', async () => {
    recordActive('s1', 'u1', at(5, 10, 1))
    recordActive('s1', 'u1', at(5, 10, 2))
    recordActive('s2', 'u1', at(5, 10, 3))
    recordActive('s3', 'u2', at(5, 10, 4))
    await flushStats(db, at(5, 10, 5))
    recordActive('s1', 'u1', at(5, 11, 1))
    await flushStats(db, at(5, 11, 2))

    expect(await activeOn(5)).toEqual([
      { hour: 10, sessions: 3, accounts: 2 },
      { hour: 11, sessions: 1, accounts: 1 },
    ])
  })

  it('keeps the larger count of an hour another server already wrote, such as the one a rolling update replaces', async () => {
    await db.insert(statsActive).values({
      hour: day(6).set({ hour: 10 }).toJSDate(),
      sessions: 5,
      accounts: 4,
    })
    recordActive('s1', 'u1', at(6, 10, 30))

    await flushStats(db, at(6, 10, 31))

    expect(await activeOn(6)).toEqual([{ hour: 10, sessions: 5, accounts: 4 }])
  })
})

describe('findActivity', () => {
  it('lists the accounts with the most requests in the last 15 minutes, with their username and failures', async () => {
    const fixtures = createFixtures()
    const busy = await fixtures.user({ username: 'busy' })
    const quiet = await fixtures.user({ username: 'quiet' })
    const now = Date.now()
    recordRequest('wallets.find', 200, busy, now)
    recordRequest('wallets.find', 200, busy, now)
    recordRequest('wallets.find', 500, busy, now)
    recordRequest('wallets.find', 200, quiet, now)
    for (let i = 0; i < 5; i++) {
      recordRequest('wallets.find', 200, quiet, now - 16 * 60_000)
    }

    const activity = await findActivity(now)

    try {
      expect(
        activity.filter(({ userId }) => [busy, quiet].includes(userId)),
      ).toEqual([
        { userId: busy, username: 'busy', requests: 3, failures: 1 },
        { userId: quiet, username: 'quiet', requests: 1, failures: 0 },
      ])
    } finally {
      await fixtures.cleanup()
    }
  })
})
