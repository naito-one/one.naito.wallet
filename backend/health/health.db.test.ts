import { gte, sum } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { db, subscriber } from '../db/database'
import { statsStarts } from '../db/schema'
import { flushStats } from '../stats/stats.service'
import { check } from './health.controller'

const request = vi.hoisted(() => ({ headers: {} as Record<string, string> }))

vi.mock('encore.dev', async (importOriginal) => ({
  ...(await importOriginal<typeof import('encore.dev')>()),
  currentRequest: () => ({ type: 'api-call', headers: request.headers }),
}))

// the stats tests store their own starts in 2001, and can run at the same time
const recent = gte(
  statsStarts.hour,
  DateTime.utc().minus({ hours: 1 }).startOf('hour').toJSDate(),
)

beforeEach(async () => {
  await db.delete(statsStarts).where(recent)
})

afterAll(async () => {
  await db.delete(statsStarts).where(recent)
  await subscriber.close()
})

it("counts the web app's and the native apps' calls as starts of each, and leaves out what polls the server", async () => {
  request.headers = { 'sec-fetch-mode': 'cors' }
  await check()
  // an Android phone
  request.headers = { origin: 'https://localhost', 'sec-fetch-mode': 'cors' }
  await check()
  // an iPhone older than iOS 16.4
  request.headers = { origin: 'capacitor://localhost' }
  await check()
  request.headers = { 'user-agent': 'Grafana' }
  await check()

  await flushStats()

  // the calls can fall on both sides of an hour
  const stored = await db
    .select({
      source: statsStarts.source,
      starts: sum(statsStarts.count).mapWith(Number),
    })
    .from(statsStarts)
    .where(recent)
    .groupBy(statsStarts.source)
    .orderBy(statsStarts.source)
  expect(stored).toEqual([
    { source: 'browser', starts: 1 },
    { source: 'native', starts: 2 },
  ])
})
