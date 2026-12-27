import { inArray, sql } from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import { db, type Executor } from '../db/database'
import {
  statsActive,
  statsFailures,
  statsRequests,
  statsStarts,
  users,
  type StartSource,
} from '../db/schema'
import log from '../lib/log'

// the counts build up in memory and `flushStats` adds them to Postgres every minute, so a request never waits on the stats
// the privacy policy promises the stored totals can't be linked to an account, and that the ids held here for an hour, or for the activity window, are never stored

/**
 * How long the cleanup keeps the totals, in ms
 */
export const STATS_RETENTION = Duration.fromObject({ years: 2 }).toMillis()

/**
 * How far back the activity of each account goes, in ms
 */
export const ACTIVITY_WINDOW = Duration.fromObject({ minutes: 15 }).toMillis()

const HOUR = Duration.fromObject({ hours: 1 }).toMillis()
const MINUTE = Duration.fromObject({ minutes: 1 }).toMillis()

/**
 * Requests per hour and status, keyed by `${hour} ${status}`
 */
let requests = new Map<string, number>()

/**
 * Starts of the app per hour and source, keyed by `${hour} ${source}`
 */
let starts = new Map<string, number>()

/**
 * Failures per day, source and status, keyed by `${day} ${status} ${source}`
 */
let failures = new Map<string, number>()

/**
 * Sessions and accounts that made a request, per hour since the epoch
 */
const active = new Map<
  number,
  { sessions: Set<string>; accounts: Set<string> }
>()

interface Activity {
  requests: number
  failures: number
}

/**
 * Requests of each account, per minute since the epoch
 */
const activity = new Map<number, Map<string, Activity>>()

function add(counts: Map<string, number>, key: string, count = 1) {
  counts.set(key, (counts.get(key) ?? 0) + count)
}

const hourOf = (time: number) => Math.floor(time / HOUR)
const dayOf = (time: number) =>
  DateTime.fromMillis(time, { zone: 'utc' }).toISODate()!

/**
 * Count a request to `endpoint`, such as `wallets.find`, answered with the HTTP `status`
 *
 * @param userId The account that made it, if it is logged in
 */
export function recordRequest(
  endpoint: string,
  status: number,
  userId: string | undefined,
  now = Date.now(),
) {
  add(requests, `${hourOf(now)} ${status}`)
  const failed = status >= 400
  if (failed) {
    countFailure(endpoint, status, now)
  }
  if (userId === undefined) {
    return
  }
  const minute = Math.floor(now / MINUTE)
  let accounts = activity.get(minute)
  if (!accounts) {
    accounts = new Map()
    activity.set(minute, accounts)
  }
  const counts = accounts.get(userId) ?? { requests: 0, failures: 0 }
  counts.requests++
  if (failed) {
    counts.failures++
  }
  accounts.set(userId, counts)
}

/**
 * Count a start of the app
 */
export function recordStart(source: StartSource, now = Date.now()) {
  add(starts, `${hourOf(now)} ${source}`)
}

/**
 * Count the session `sessionId` of the account `userId` as active this hour
 */
export function recordActive(
  sessionId: string,
  userId: string,
  now = Date.now(),
) {
  const hour = hourOf(now)
  let seen = active.get(hour)
  if (!seen) {
    seen = { sessions: new Set(), accounts: new Set() }
    active.set(hour, seen)
  }
  seen.sessions.add(sessionId)
  seen.accounts.add(userId)
}

/**
 * Count a failure of `source`, such as an endpoint or what failed outside a request
 *
 * @param status HTTP status of the answer, or of the provider's answer
 */
export function countFailure(source: string, status = 0, now = Date.now()) {
  add(failures, `${dayOf(now)} ${status} ${source}`)
}

/**
 * Log a failure outside a request and count it, under the HTTP status of the provider that refused it
 *
 * @param message Says what failed. It is also the failure's source in the dashboards, so it must never hold an id
 */
export function reportFailure(
  message: string,
  err?: unknown,
  now = Date.now(),
) {
  if (err === undefined) {
    log.error(message)
  } else {
    log.error(err, message)
  }
  const status =
    err instanceof Error && 'status' in err && typeof err.status === 'number'
      ? err.status
      : 0
  countFailure(message, status, now)
}

/**
 * Add what was counted since the last flush to Postgres. What fails to be written stays for the next flush
 */
export async function flushStats(executor: Executor = db, now = Date.now()) {
  const flushedRequests = requests
  const flushedStarts = starts
  const flushedFailures = failures
  requests = new Map()
  starts = new Map()
  failures = new Map()
  // a set keeps growing until its hour ends, so we write its size again each time, and only the larger one counts
  const sizes = [...active].map(([hour, { sessions, accounts }]) => ({
    hour: new Date(hour * HOUR),
    sessions: sessions.size,
    accounts: accounts.size,
  }))
  try {
    await executor.transaction(async (tx) => {
      if (flushedRequests.size) {
        await tx
          .insert(statsRequests)
          .values(
            [...flushedRequests].map(([key, count]) => {
              const [hour, status] = key.split(' ')
              return {
                hour: new Date(Number(hour) * HOUR),
                status: Number(status),
                count,
              }
            }),
          )
          .onConflictDoUpdate({
            target: [statsRequests.hour, statsRequests.status],
            set: { count: sql`${statsRequests.count} + excluded.count` },
          })
      }
      if (flushedStarts.size) {
        await tx
          .insert(statsStarts)
          .values(
            [...flushedStarts].map(([key, count]) => {
              const [hour, source] = key.split(' ')
              return {
                hour: new Date(Number(hour) * HOUR),
                source: source as StartSource,
                count,
              }
            }),
          )
          .onConflictDoUpdate({
            target: [statsStarts.hour, statsStarts.source],
            set: { count: sql`${statsStarts.count} + excluded.count` },
          })
      }
      if (flushedFailures.size) {
        await tx
          .insert(statsFailures)
          .values(
            [...flushedFailures].map(([key, count]) => {
              const [day, status, ...source] = key.split(' ')
              return {
                day: day!,
                source: source.join(' '),
                status: Number(status),
                count,
              }
            }),
          )
          .onConflictDoUpdate({
            target: [
              statsFailures.day,
              statsFailures.source,
              statsFailures.status,
            ],
            set: { count: sql`${statsFailures.count} + excluded.count` },
          })
      }
      if (sizes.length) {
        await tx
          .insert(statsActive)
          .values(sizes)
          .onConflictDoUpdate({
            target: statsActive.hour,
            set: {
              sessions: sql`greatest(${statsActive.sessions}, excluded.sessions)`,
              accounts: sql`greatest(${statsActive.accounts}, excluded.accounts)`,
            },
          })
      }
    })
  } catch (err) {
    for (const [key, count] of flushedRequests) {
      add(requests, key, count)
    }
    for (const [key, count] of flushedStarts) {
      add(starts, key, count)
    }
    for (const [key, count] of flushedFailures) {
      add(failures, key, count)
    }
    throw err
  } finally {
    forgetOldActivity(now)
  }
  for (const hour of active.keys()) {
    if (hour < hourOf(now)) {
      active.delete(hour)
    }
  }
}

/**
 * Forget the requests of each account older than `ACTIVITY_WINDOW`
 */
function forgetOldActivity(now: number) {
  const oldest = Math.floor((now - ACTIVITY_WINDOW) / MINUTE)
  for (const minute of activity.keys()) {
    if (minute < oldest) {
      activity.delete(minute)
    }
  }
}

/**
 * Requests of an account within `ACTIVITY_WINDOW`
 */
export interface AccountActivity extends Activity {
  userId: string
  username: string
}

/**
 * How many accounts `findActivity` lists
 */
const ACTIVITY_LIMIT = 50

/**
 * Get the accounts that made the most requests within `ACTIVITY_WINDOW`, most first
 */
export async function findActivity(
  now = Date.now(),
): Promise<AccountActivity[]> {
  forgetOldActivity(now)
  const totals = new Map<string, Activity>()
  for (const accounts of activity.values()) {
    for (const [userId, counts] of accounts) {
      const total = totals.get(userId) ?? { requests: 0, failures: 0 }
      total.requests += counts.requests
      total.failures += counts.failures
      totals.set(userId, total)
    }
  }
  const top = [...totals]
    .sort(([, a], [, b]) => b.requests - a.requests)
    .slice(0, ACTIVITY_LIMIT)
  if (!top.length) {
    return []
  }
  const usernames = new Map(
    (
      await db
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(
          inArray(
            users.id,
            top.map(([userId]) => userId),
          ),
        )
    ).map(({ id, username }) => [id, username]),
  )
  // an account deleted since has no username any more, and nothing left to act on
  return top.flatMap(([userId, counts]) => {
    const username = usernames.get(userId)
    return username === undefined ? [] : [{ userId, username, ...counts }]
  })
}
