import { Duration } from 'luxon'
import { reportFailure } from '../stats/stats.service'
import { cancelQueuedSubscriptions } from './stores.service'

/**
 * How often each backend node retries cancelling the Google Play subscriptions of deleted accounts, in ms
 */
const CANCELLATION_INTERVAL = Duration.fromObject({ hours: 6 }).toMillis()

// Encore's CronJob only fires on Encore Cloud, so every node runs its own timer
async function run() {
  try {
    await cancelQueuedSubscriptions()
  } catch (err) {
    reportFailure('Failed to cancel the queued Google Play subscriptions', err)
  }
}

void run()
setInterval(run, CANCELLATION_INTERVAL).unref()
