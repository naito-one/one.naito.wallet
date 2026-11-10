<script setup lang="ts">
import { Duration } from 'luxon'
import { delay } from '~/lib/shared'
import {
  refreshSubscription,
  subscription,
  takePaidBefore,
  type PaidBefore,
} from '~/lib/subscription'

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

// PostFinance sends the payer back to `?payment=success` or `?payment=failed`
const payment = route.query.payment
const open = ref(payment === 'success' || payment === 'failed')
const waiting = ref(payment === 'success')
const credited = ref(false)
const errored = ref(false)

if (open.value) {
  // without the query, a reload doesn't wait for the webhook again
  router.replace({ query: { ...route.query, payment: undefined } })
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
  setTimeout(() => {
    open.value = false
  }, OUTCOME_DURATION)
})

function dismiss() {
  if (!waiting.value) {
    open.value = false
  }
}

const notice = computed(() => {
  if (payment === 'failed') {
    return {
      title: t('components.depositResult.failed'),
      icon: 'material-symbols:error-outline-rounded',
      class: 'text-error',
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
  <UModal
    v-model:open="open"
    fullscreen
    :dismissible="!waiting"
    :close="false"
    :title="notice.title"
  >
    <template #content>
      <div
        class="flex h-full flex-col items-center justify-center p-7"
        @click="dismiss"
      >
        <Transition
          mode="out-in"
          enter-active-class="transition-opacity duration-300"
          leave-active-class="transition-opacity duration-300"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
        >
          <div
            :key="notice.icon"
            class="flex flex-col items-center gap-6 text-center"
          >
            <UIcon :name="notice.icon" class="size-32" :class="notice.class" />
            <p class="text-xl">{{ notice.title }}</p>
          </div>
        </Transition>
      </div>
    </template>
  </UModal>
</template>
