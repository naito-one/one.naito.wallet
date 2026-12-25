<script setup lang="ts">
import { DateTime, Duration } from 'luxon'
import { NetworkError } from '~/lib/errors'
import { authenticatedClient, lockedSession } from '~/lib/session'
import { delay } from '~/lib/shared'
import {
  refreshSubscription,
  subscription,
  takeOrder,
  type Order,
} from '~/lib/subscription'
import { printPage } from '~/utils'
import type { Notice } from './Status.vue'

/**
 * How long we wait for Payrexx's webhook once the payer comes back, in ms
 */
const WEBHOOK_TIMEOUT = Duration.fromObject({ minutes: 2 }).toMillis()

/**
 * Time between two checks for what the webhook changed, in ms
 */
const WEBHOOK_POLL_INTERVAL = Duration.fromObject({ seconds: 3 }).toMillis()

/**
 * How long the outcome of a failed or Bitcoin payment stays on screen before the modal closes itself, in ms
 */
const OUTCOME_DURATION = Duration.fromObject({ seconds: 4 }).toMillis()

/**
 * Where a payment provider sent the payer back from: Payrexx to `?payment=success` or `?payment=failed`, BTCPay to `?payment=btcpay`
 */
type Payment = 'success' | 'failed' | 'btcpay'

/**
 * An order we saw credited. The user can keep it as a confirmation
 */
interface Confirmed {
  order: Order
  paidOn: DateTime
  /**
   * The account's `paidUntil` right after the credit, so a later change doesn't alter the confirmation
   */
  paidUntil: string | null
}

const emit = defineEmits<{
  /**
   * We cancelled the deposit of a payment the payer came back from without paying
   */
  cancelled: []
}>()

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const client = authenticatedClient()

const payment = ref<Payment | null>(null)
const open = ref(false)
const waiting = ref(false)
const errored = ref(false)
const confirmed = ref<Confirmed | null>(null)

useModalHistory(open, () => !waiting.value)

let unmounted = false
onUnmounted(() => {
  unmounted = true
})

/**
 * Get the deposit `transactionId` from the server. Undefined once the server deleted it
 */
async function findDeposit(transactionId: string) {
  const { deposits } = await client.deposits.list()
  return deposits.find((deposit) => deposit.transactionId === transactionId)
}

/**
 * Returns true once the server credited the deposit `transactionId`. The server deletes a credited single deposit, and marks a recurring one as credited
 *
 * False while the server can't be reached, so we keep waiting
 */
async function isCredited(transactionId: string): Promise<boolean> {
  try {
    const deposit = await findDeposit(transactionId)
    return !deposit || deposit.credited
  } catch (err) {
    if (err instanceof NetworkError) {
      return false
    }
    throw err
  }
}

/**
 * Ask the server again until it credited the order, or until we give up waiting for Payrexx's webhook
 *
 * We poll because the deposits endpoint is a plain request, not a stream
 */
async function waitForCredit(order: Order): Promise<boolean> {
  const deadline = Date.now() + WEBHOOK_TIMEOUT
  let credited = await isCredited(order.transactionId)
  while (!credited && !unmounted && Date.now() < deadline) {
    await delay(WEBHOOK_POLL_INTERVAL)
    credited = await isCredited(order.transactionId)
  }
  return credited
}

/**
 * Cancel the deposit of an order the payer came back from without paying. Payrexx tells the server about a declined payment, but not about a payment page the payer left
 */
async function cancelUnpaid(order: Order) {
  try {
    const deposit = await findDeposit(order.transactionId)
    // a credited deposit was paid all the same, such as from another tab
    if (deposit && !deposit.credited) {
      await client.deposits.cancel(deposit.id)
      emit('cancelled')
    }
  } catch (err) {
    // the server deletes the deposit itself once its payment page has expired
    console.error('Failed to cancel the unpaid deposit', err)
  }
}

async function onReturn(value: Payment) {
  // without the query, a reload doesn't wait for the payment again
  // we keep the path, because a query alone resolves to `/subscription` without the trailing slash, and the overlays close on a new path
  void router.replace({
    path: route.path,
    query: { ...route.query, payment: undefined },
  })
  // taken on every return, so a later one doesn't confirm an order the user abandoned
  const order = takeOrder()
  payment.value = value
  errored.value = false
  confirmed.value = null
  open.value = true
  if (value === 'failed' && order !== null) {
    void cancelUnpaid(order)
  }
  if (value === 'success') {
    waiting.value = true
    try {
      const credited = order !== null && (await waitForCredit(order))
      await refreshSubscription()
      if (credited) {
        confirmed.value = {
          order,
          paidOn: DateTime.now(),
          paidUntil: subscription.value?.paidUntil ?? null,
        }
      }
    } catch (err) {
      console.error('Failed to wait for the payment', err)
      errored.value = true
    } finally {
      waiting.value = false
    }
  }
  // a confirmation, or the note on how to get a receipt without one, stays until the user closes it
  if (value === 'success') {
    return
  }
  // the unlock modal hides the outcome, so we show it for its full duration once the user can see it
  await until(lockedSession).toBe(null)
  setTimeout(() => {
    open.value = false
  }, OUTCOME_DURATION)
}

// the apps get the payer back through an app link. It pushes the route, maybe while this page is already open
watch(
  () => route.query.payment,
  (value) => {
    if (value === 'success' || value === 'failed' || value === 'btcpay') {
      void onReturn(value)
    }
  },
  { immediate: true },
)

// the overlay also closes when the user leaves the page. Then we don't send the user home
const page = route.path
// after a confirmed payment, the user goes on to their wallets
watch(open, (value) => {
  if (!value && confirmed.value && route.path === page) {
    void navigateTo('/')
  }
})

function print() {
  // a date in the name keeps a saved PDF from replacing an earlier one
  void printPage(
    t('components.depositResult.fileName', {
      date: confirmed.value!.paidOn.toISODate(),
    }),
  )
}

const notice = computed<Notice>(() => {
  if (payment.value === 'failed') {
    return {
      title: t('components.depositResult.failed'),
      icon: 'material-symbols:error-outline-rounded',
      class: 'text-error',
    }
  }
  // the blockchain takes far longer to confirm than we would wait
  if (payment.value === 'btcpay') {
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
  if (confirmed.value) {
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
  <!-- after a payment through Payrexx, only the button closes the screen, so a stray tap can't lose the confirmation or the way to get a receipt -->
  <DepositStatus
    v-model:open="open"
    :notice="notice"
    :dismissible="payment !== 'success' && !lockedSession"
    :modal="!lockedSession"
  >
    <template v-if="payment === 'success' && !waiting">
      <DepositConfirmation
        v-if="confirmed"
        :order="confirmed.order"
        :paid-on="confirmed.paidOn"
        :paid-until="confirmed.paidUntil"
      />
      <!-- the payment may have gone through all the same, and support can give a receipt for it -->
      <i18n-t
        scope="global"
        v-else
        keypath="components.depositResult.receipt.base"
        tag="p"
        class="text-muted max-w-sm"
      >
        <template #support>
          <NaitoOneLink page="support">{{
            t('components.depositResult.receipt.support')
          }}</NaitoOneLink>
        </template>
      </i18n-t>
      <div class="flex w-full max-w-sm flex-col gap-2">
        <UButton
          v-if="confirmed"
          color="secondary"
          icon="material-symbols:print-outline-rounded"
          block
          @click="print"
        >
          {{ t('components.depositResult.save') }}
        </UButton>
        <UButton color="neutral" variant="subtle" block @click="open = false">
          {{ t('general.close') }}
        </UButton>
      </div>
    </template>
  </DepositStatus>
  <!-- unmounted once closed, so it can't take over printing anything else, such as the cash slip -->
  <PrintPage v-if="open && confirmed">
    <div class="p-[25mm] text-[11pt]">
      <h1 class="mb-[8mm] text-[18pt] font-bold">
        {{ t('components.depositResult.printName') }}
      </h1>
      <DepositConfirmation
        :order="confirmed.order"
        :paid-on="confirmed.paidOn"
        :paid-until="confirmed.paidUntil"
      />
    </div>
  </PrintPage>
</template>
