import log from 'encore.dev/log'
import { cleanUp } from './cleanup.service'

/**
 * How often each backend node tries to run the cleanup, in ms
 */
const CLEANUP_INTERVAL = 6 * 60 * 60 * 1000

// Encore's CronJob only fires on Encore Cloud, so every node runs its own timer
// the advisory lock in `cleanUp` lets one node run at a time
async function run() {
  try {
    if (!(await cleanUp())) {
      log.info('Skipped the cleanup, another node is running it')
    }
  } catch (err) {
    log.error(err, 'Failed to clean up')
  }
}

void run()
setInterval(run, CLEANUP_INTERVAL).unref()
