import { lt, sql } from 'drizzle-orm'
import { type Executor } from '../db/database'
import { openBeta } from '../db/schema'

interface OpenBeta {
  end: Date
  /**
   * How many accounts get free months
   */
  seats: number
  freeMonths: number
}

/**
 * Returns a positive whole number from the env var `name`
 *
 * @throws Error if it isn't one
 */
function positiveInteger(name: string): number {
  const value = Number(process.env[name] || NaN)
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`OPEN_BETA=true needs ${name}, as a whole number above 0`)
  }
  return value
}

/**
 * Returns the open beta's settings while `OPEN_BETA=true`, otherwise null
 *
 * @throws Error if `OPEN_BETA=true` and a setting is missing or invalid
 */
function configuredOpenBeta(): OpenBeta | null {
  if (process.env.OPEN_BETA !== 'true') {
    return null
  }
  const end = new Date(process.env.OPEN_BETA_END_DATE ?? '')
  if (Number.isNaN(end.getTime())) {
    throw new Error(
      'OPEN_BETA=true needs OPEN_BETA_END_DATE, as an ISO 8601 date such as 2027-04-01T12:00:00Z',
    )
  }
  return {
    end,
    seats: positiveInteger('OPEN_BETA_SEATS'),
    freeMonths: positiveInteger('OPEN_BETA_FREE_MONTHS'),
  }
}

// refuse to boot on a bad setting, rather than failing every signup
configuredOpenBeta()

/**
 * When the open beta ends. Null outside the open beta, and once it ended
 */
export function openBetaEnd(now = new Date()): Date | null {
  const beta = configuredOpenBeta()
  return beta && beta.end > now ? beta.end : null
}

/**
 * Give a new account one of the open beta's seats. Returns how many months it gets for free, 'full' once every seat is taken, or null outside the open beta
 *
 * The seat row stays locked until `tx` ends, so signups take seats one at a time, and a signup rolled back gives its seat back
 */
export async function takeSeat(
  tx: Executor,
  now: Date,
): Promise<number | 'full' | null> {
  const beta = configuredOpenBeta()
  if (!beta || beta.end <= now) {
    return null
  }
  // the first seat creates the row. `seats` is at least 1, so it is always free
  const [taken] = await tx
    .insert(openBeta)
    .values({ id: 1, seatsTaken: 1 })
    .onConflictDoUpdate({
      target: openBeta.id,
      set: { seatsTaken: sql`${openBeta.seatsTaken} + 1` },
      setWhere: lt(openBeta.seatsTaken, beta.seats),
    })
    .returning({ seatsTaken: openBeta.seatsTaken })
  return taken ? beta.freeMonths : 'full'
}
