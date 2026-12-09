import { Duration } from 'luxon'
import { reportFailure } from '../stats/stats.service'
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
    reportFailure('Failed to charge the due renewals', err)
  }
  try {
    await settleOpenInvoices()
  } catch (err) {
    reportFailure('Failed to settle the open BTCPay invoices', err)
  }
  try {
    await deleteQueuedTokens()
  } catch (err) {
    reportFailure('Failed to delete the queued tokens', err)
  }
}

void run()
setInterval(run, RENEWAL_INTERVAL).unref()
