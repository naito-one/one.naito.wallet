import { Duration } from 'luxon'
import log from 'encore.dev/log'
import {
  chargeDueDeposits,
  deleteQueuedTokens,
  settleOpenInvoices,
} from './deposits.service'

/**
 * How often each backend node charges the due renewals, settles the BTCPay invoices whose webhook never came and retries deleting the tokens of deleted accounts, in ms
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
    await settleOpenInvoices()
  } catch (err) {
    log.error(err, 'Failed to settle the open BTCPay invoices')
  }
  try {
    await deleteQueuedTokens()
  } catch (err) {
    log.error(err, 'Failed to delete the queued tokens')
  }
}

void run()
setInterval(run, RENEWAL_INTERVAL).unref()
