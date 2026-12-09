import { Duration } from 'luxon'
import log from '../lib/log'
import { reportFailure } from '../stats/stats.service'
import { cleanUp } from './cleanup.service'

/**
 * How often each backend node tries to run the cleanup, in ms
 */
const CLEANUP_INTERVAL = Duration.fromObject({ hours: 6 }).toMillis()

// Encore's CronJob only fires on Encore Cloud, so every node runs its own timer
// the advisory lock in `cleanUp` lets one node run at a time
async function run() {
  try {
    if (!(await cleanUp())) {
      log.info('Skipped the cleanup, another node is running it')
    }
  } catch (err) {
    reportFailure('Failed to clean up', err)
  }
}

void run()
setInterval(run, CLEANUP_INTERVAL).unref()
