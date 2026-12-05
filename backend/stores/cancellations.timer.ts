import { Duration } from 'luxon'
import log from 'encore.dev/log'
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
    log.error(err, 'Failed to cancel the queued Google Play subscriptions')
  }
}

void run()
setInterval(run, CANCELLATION_INTERVAL).unref()
