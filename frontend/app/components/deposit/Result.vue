<script setup lang="ts">
import { Duration } from 'luxon'
import { lockedSession } from '~/lib/session'
import { delay } from '~/lib/shared'
import {
  refreshSubscription,
  subscription,
  takePaidBefore,
  type PaidBefore,
} from '~/lib/subscription'
import type { Notice } from './Status.vue'

/**
 * How long we wait for PostFinance's webhook once the payer comes back, in ms
 */
const WEBHOOK_TIMEOUT = Duration.fromObject({ minutes: 2 }).toMillis()

/**
 * Time between two checks for what the webhook changed, in ms
 */
const WEBHOOK_POLL_INTERVAL = Duration.fromObject({ seconds: 3 }).toMillis()

/**
 * How long the outcome stays on screen before the modal closes itself, in ms
 */
const OUTCOME_DURATION = Duration.fromObject({ seconds: 4 }).toMillis()

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// PostFinance sends the payer back to `?payment=success` or `?payment=failed`, BTCPay to `?payment=btcpay`
const payment = route.query.payment
const open = ref(
  payment === 'success' || payment === 'failed' || payment === 'btcpay',
)
const waiting = ref(payment === 'success')
const credited = ref(false)
const errored = ref(false)

if (open.value) {
  // without the query, a reload doesn't wait for the webhook again
  // we keep the path, because a query alone resolves to `/subscription` without the trailing slash, and the overlays close on a new path
  router.replace({
    path: route.path,
    query: { ...route.query, payment: undefined },
  })
}
useModalHistory(open, () => !waiting.value)

let unmounted = false
onUnmounted(() => {
  unmounted = true
})

function changedSince(before: PaidBefore) {
  const value = subscription.value
  return value !== null && value.paidUntil !== before?.paidUntil
}

/**
 * Ask the server again until `paidUntil` changes, or until we give up waiting for PostFinance's webhook
 *
 * We poll because the subscription endpoint is a plain request, not a stream
 */
async function waitForCredit() {
  const remembered = takePaidBefore()
  await refreshSubscription()
  const before = remembered ?? subscription.value
  const deadline = Date.now() + WEBHOOK_TIMEOUT
  const stillWaiting = () =>
    !unmounted && !changedSince(before) && Date.now() < deadline
  while (stillWaiting()) {
    await delay(WEBHOOK_POLL_INTERVAL)
    await refreshSubscription()
  }
  credited.value = changedSince(before)
}

onMounted(async () => {
  if (!open.value) {
    return
  }
  if (waiting.value) {
    try {
      await waitForCredit()
    } catch (err) {
      console.error('Failed to wait for the payment', err)
      errored.value = true
    } finally {
      waiting.value = false
    }
  }
  // the unlock modal hides the outcome, so we show it for its full duration once the user can see it
  await until(lockedSession).toBe(null)
  setTimeout(() => {
    open.value = false
  }, OUTCOME_DURATION)
})

const notice = computed<Notice>(() => {
  if (payment === 'failed') {
    return {
      title: t('components.depositResult.failed'),
      icon: 'material-symbols:error-outline-rounded',
      class: 'text-error',
    }
  }
  // the blockchain takes far longer to confirm than we would wait
  if (payment === 'btcpay') {
    return {
      title: t('components.depositResult.btcpay'),
      icon: 'material-symbols:schedule-outline-rounded',
      class: 'text-primary',
    }
  }
  if (waiting.value) {
    return {
      title: t('components.depositResult.waiting'),
      icon: 'material-symbols:progress-activity',
      class: 'text-primary animate-spin',
    }
  }
  if (errored.value) {
    return {
      title: t('components.depositResult.error'),
      icon: 'material-symbols:error-outline-rounded',
      class: 'text-error',
    }
  }
  if (credited.value) {
    return {
      title: t('components.depositResult.credited'),
      icon: 'material-symbols:check-circle-outline-rounded',
      class: 'text-success',
    }
  }
  return {
    title: t('components.depositResult.timeout'),
    icon: 'material-symbols:warning-outline-rounded',
    class: 'text-warning',
  }
})
</script>
<template>
  <!-- while the session is locked, the unlock modal opens over this overlay and must keep taking input -->
  <DepositStatus
    v-model:open="open"
    :notice="notice"
    :dismissible="!waiting && !lockedSession"
    :modal="!lockedSession"
  />
</template>
