import { Duration } from 'luxon'
import log from 'encore.dev/log'
import { chargeDueDeposits, deleteQueuedTokens } from './deposits.service'

/**
 * How often each backend node charges the due renewals and retries deleting the tokens of deleted accounts, in ms
 */
const RENEWAL_INTERVAL = Duration.fromObject({ hours: 6 }).toMillis()

// Encore's CronJob only fires on Encore Cloud, so every node runs its own timer
async function run() {
  try {
    await chargeDueDeposits()
  } catch (err) {
    log.error(err, 'Failed to charge the due renewals')
  }
  try {
    await deleteQueuedTokens()
  } catch (err) {
    log.error(err, 'Failed to delete the queued tokens')
  }
}

void run()
setInterval(run, RENEWAL_INTERVAL).unref()
