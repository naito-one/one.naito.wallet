import { Duration } from 'luxon'
import { flushStats, reportFailure } from './stats.service'

/**
 * How often the counts in memory are added to Postgres, in ms
 */
const FLUSH_INTERVAL = Duration.fromObject({ minutes: 1 }).toMillis()

// a server stopping loses what it counted since its last flush
setInterval(() => {
  flushStats().catch((err) => reportFailure('Failed to write the stats', err))
}, FLUSH_INTERVAL).unref()
