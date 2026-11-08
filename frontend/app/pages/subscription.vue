<script setup lang="ts">
import { DateTime, Duration } from 'luxon'
import type { deposits, users } from '~/lib/client'
import { formatMoney } from '~/lib/money'
import { authenticatedClient, lockedSession, session } from '~/lib/session'
import {
  MONTHLY_PRICE,
  PAYMENT_METHODS,
  RECURRING_INTERVALS,
  depositAllowed,
  type PaymentMethodName,
} from '~/lib/shared'
import { refreshSubscription, subscription } from '~/lib/subscription'

const CURRENCY = 'CHF'

/**
 * How long we wait for PostFinance's webhook once the payer comes back, in ms
 */
const WEBHOOK_TIMEOUT = Duration.fromObject({ minutes: 2 }).toMillis()

/**
 * Time between two checks for what the webhook changed, in ms
 */
const WEBHOOK_POLL_INTERVAL = Duration.fromObject({ seconds: 3 }).toMillis()

/**
 * `sessionStorage` key of the payment the user started on PostFinance. The page they come back to waits for the webhook to handle it
 */
const PAYMENT_KEY = 'nt1:wallet:payment'

interface StartedPayment {
  /**
   * The deposit the payment is for. The webhook deletes it if the payment fails
   */
  depositId: string
  /**
   * What the server said about the account before the payment. Null if it hadn't answered yet
   */
  before: Pick<users.CurrentUser, 'paidUntil'> | null
}

const localePath = useLocalePath()
const route = useRoute()
const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()
const failed = useErrorToast()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'), { replace: true })
}

const client = authenticatedClient()

function money(centimes: number) {
  return formatMoney(centimes / 100, CURRENCY, numberLocale.value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(localeProperties.value.language)
}

type Plan = 'single' | 'recurring'

const plan = ref<Plan>('single')
const plans = computed(() =>
  (['single', 'recurring'] as const).map((value) => ({
    value,
    label: t(`pages.subscription.plans.${value}.label`),
    description: t(`pages.subscription.plans.${value}.description`, {
      monthly: money(MONTHLY_PRICE),
    }),
  })),
)

/**
 * Amount of a single payment, in francs
 */
const francs = ref(12)
/**
 * Months between two charges of a recurring payment
 */
const months = ref(12)
const intervals = computed(() =>
  RECURRING_INTERVALS.map((n) => ({
    value: n,
    label: t('pages.subscription.interval', { n }),
    description: money(n * MONTHLY_PRICE),
  })),
)

const recurringInterval = computed(() =>
  plan.value === 'recurring' ? months.value : null,
)
const amount = computed(() =>
  recurringInterval.value === null
    ? Math.round((francs.value ?? 0) * 100)
    : recurringInterval.value * MONTHLY_PRICE,
)
const method = ref<PaymentMethodName>('twint')

const methods = computed(() =>
  (Object.keys(PAYMENT_METHODS) as PaymentMethodName[])
    .filter((name) =>
      depositAllowed(name, recurringInterval.value, amount.value),
    )
    .map((name) => ({
      value: name,
      label: t(`pages.subscription.methods.${name}`),
    })),
)

const openDeposits = ref<deposits.DepositView[]>([])

async function loadDeposits() {
  openDeposits.value = (await client.deposits.list()).deposits
}

const paying = ref(false)
const cancelling = ref<string>()

async function cancel(id: string) {
  cancelling.value = id
  try {
    await client.deposits.cancel(id)
    await loadDeposits()
  } catch (err) {
    failed(t('pages.subscription.cancelFailed'), err)
  } finally {
    cancelling.value = undefined
  }
}

/**
 * Transaction id of the bank or cash payment the user just started
 */
const announced = ref<string>()

async function pay() {
  paying.value = true
  try {
    // the server only learns the method and amount when PostFinance needs them
    const created = await client.deposits.create({
      recurringInterval: recurringInterval.value,
      gateway: PAYMENT_METHODS[method.value].postfinance
        ? { method: method.value, amount: amount.value }
        : undefined,
    })
    if (created.link) {
      rememberPayment(created.deposit.id)
      window.location.href = created.link
      return
    }
    announced.value = created.deposit.transactionId
    await loadDeposits()
  } catch (err) {
    failed(t('pages.subscription.payFailed'), err)
  } finally {
    paying.value = false
  }
}

function rememberPayment(depositId: string) {
  const value = subscription.value
  const payment: StartedPayment = {
    depositId,
    before: value && { paidUntil: value.paidUntil },
  }
  try {
    sessionStorage.setItem(PAYMENT_KEY, JSON.stringify(payment))
  } catch {
    // without storage, the page we come back to compares with its first answer
  }
}

function takeStartedPayment(): StartedPayment | null {
  try {
    const raw = sessionStorage.getItem(PAYMENT_KEY)
    sessionStorage.removeItem(PAYMENT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const started = route.query.payment ? takeStartedPayment() : null
const waitingForCredit = ref(false)
const credited = ref(false)
let unmounted = false
onUnmounted(() => {
  unmounted = true
})

function changedSince(before: StartedPayment['before']) {
  const value = subscription.value
  return value !== null && value.paidUntil !== before?.paidUntil
}

/**
 * Call `refresh` until `handled` returns true, or until we give up waiting for PostFinance's webhook
 *
 * The sync stream refuses an inactive account, so nothing can push the change to us
 */
async function pollWebhook(
  handled: () => boolean,
  refresh: () => Promise<void>,
) {
  const deadline = Date.now() + WEBHOOK_TIMEOUT
  const stillWaiting = () => !unmounted && !handled() && Date.now() < deadline
  while (stillWaiting()) {
    await new Promise((resolve) => setTimeout(resolve, WEBHOOK_POLL_INTERVAL))
    await refresh()
  }
}

async function waitForCredit() {
  waitingForCredit.value = true
  await refreshSubscription()
  const before = started?.before ?? subscription.value
  await pollWebhook(() => changedSince(before), refreshSubscription)
  credited.value = changedSince(before)
  waitingForCredit.value = false
}

async function waitForFailedDeposit(depositId: string) {
  await pollWebhook(
    () => !openDeposits.value.some((deposit) => deposit.id === depositId),
    loadDeposits,
  )
}

onMounted(() => {
  loadDeposits()
    .then(() => {
      if (route.query.payment === 'failed' && started) {
        waitForFailedDeposit(started.depositId).catch((err) =>
          console.error('Failed to wait for the failed payment', err),
        )
      }
    })
    .catch((err) => failed(t('pages.subscription.loadFailed'), err))
  if (route.query.payment === 'success') {
    waitForCredit().catch((err) =>
      console.error('Failed to wait for the payment', err),
    )
  } else {
    refreshSubscription().catch((err) =>
      console.error('Failed to load the subscription', err),
    )
  }
})

const paymentNotice = computed(() => {
  const payment = route.query.payment
  if (payment === 'failed') {
    return {
      title: t('pages.subscription.returned.failed'),
      icon: 'material-symbols:error-outline-rounded',
      color: 'error' as const,
    }
  }
  if (payment !== 'success') {
    return null
  }
  if (waitingForCredit.value) {
    return {
      title: t('pages.subscription.returned.waiting'),
      icon: 'material-symbols:progress-activity',
      color: 'info' as const,
    }
  }
  if (credited.value) {
    return {
      title: t('pages.subscription.returned.credited'),
      icon: 'material-symbols:check-circle-outline-rounded',
      color: 'success' as const,
    }
  }
  return {
    title: t('pages.subscription.returned.timeout'),
    icon: 'material-symbols:warning-outline-rounded',
    color: 'warning' as const,
  }
})

const status = computed(() => {
  if (!subscription.value) {
    return null
  }

  if (subscription.value.lifetime) {
    return {
      icon: 'material-symbols:favorite-outline-rounded',
      color: 'primary' as const,
      label: t('pages.subscription.status.lifetime'),
    }
  }
  if (!subscription.value.paidUntil) {
    return {
      icon: 'material-symbols:sim-card-outline-rounded',
      color: 'neutral' as const,
      label: t('pages.subscription.status.never'),
    }
  }

  const paidUntil = new Date(subscription.value.paidUntil)

  if (paidUntil.getTime() > Date.now()) {
    const until =
      DateTime.fromJSDate(paidUntil, { zone: 'utc' }).toRelative({
        locale: localeProperties.value.language,
      }) ?? t('general.unknown')
    return {
      icon: 'material-symbols:check-circle-outline-rounded',
      color: 'success' as const,
      label: t('pages.subscription.status.expiresIn', { until }),
    }
  }

  return {
    icon: subscription.value.active
      ? 'material-symbols:warning-outline-rounded'
      : 'material-symbols:cloud-off-outline-rounded',
    color: subscription.value.active
      ? ('warning' as const)
      : ('error' as const),
    label: t('pages.subscription.status.expiredOn', {
      date: paidUntil.toLocaleDateString(localeProperties.value.language),
    }),
  }
})

const makeDepositLabel = computed(() => {
  if (!subscription.value) {
    return null
  }

  if (!subscription.value.paidUntil) {
    return t('pages.subscription.offer.getStarted')
  }
  if (!subscription.value.paid) {
    return t('pages.subscription.offer.renew')
  }
  return t('pages.subscription.offer.extend')
})

function depositTitle(deposit: deposits.DepositView) {
  return deposit.recurringInterval === null
    ? t('pages.subscription.deposits.single')
    : t('pages.subscription.deposits.recurring', {
        amount: money(deposit.recurringInterval * MONTHLY_PRICE),
        n: deposit.recurringInterval,
      })
}
</script>
<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <h2 class="text-center text-2xl">
      {{ $t('pages.subscription.subscription') }}
    </h2>
    <h3 class="text-muted mt-2 text-center text-lg">
      {{ $t('pages.subscription.description') }}
    </h3>
    <!-- TODO: actual skeleton -->
    <USkeleton v-if="!status" class="mx-auto mt-2 h-6 w-48" />
    <template v-else>
      <h4 class="mt-6 text-center">
        {{ t('pages.subscription.status.title') }}
      </h4>
      <UBadge
        :icon="status.icon"
        :color="status.color"
        :label="status.label"
        variant="soft"
        size="xl"
        class="mt-1 rounded-full px-3 py-1.5"
        :ui="{ leadingIcon: 'size-4' }"
      />

      <section
        v-if="!subscription!.lifetime"
        class="border-accented dark:bg-elevated mt-6 w-full max-w-sm rounded-xl border p-6 xl:mt-12"
      >
        <h4 class="mb-1 text-2xl font-medium">Single price</h4>
        <p class="text-muted mb-3">Cheap and substainable</p>
        <p>
          <span class="text-highlighted text-4xl font-bold">CHF 3</span
          ><span class="text-muted text-2xl">/month</span>
        </p>
        <div class="border-accented my-6 w-full border-t"></div>
        <ul class="flex flex-col gap-1.5">
          <li class="text-muted flex items-center gap-1.5">
            <UIcon
              name="material-symbols:account-balance-wallet-outline"
            /><span>All free features</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:domino-mask-outline"
              class="wallet-primary"
            /><span>Zero-trust, anonymous</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:encrypted-outline-rounded"
              class="wallet-primary"
            /><span>End-to-end encryption</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:sync-alt-rounded"
              class="wallet-primary"
            /><span>Real-time syncronization</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:share-outline"
              class="wallet-primary"
            /><span>Wallet sharing</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:database-outline"
              class="wallet-primary"
            /><span>100MB storage</span
            ><IconLink
              label="yay"
              icon="material-symbols:info-outline-rounded"
            />
          </li>
        </ul>
        <UButton variant="soft" block class="mt-6">{{
          makeDepositLabel
        }}</UButton>
      </section>
    </template>

    <!--
    <UAlert
      v-if="paymentNotice"
      :title="paymentNotice.title"
      :icon="paymentNotice.icon"
      :color="paymentNotice.color"
      :ui="{ icon: waitingForCredit ? 'animate-spin' : '' }"
      variant="soft"
    />

    <section
      v-if="subscription && !subscription.lifetime"
      class="flex w-full flex-col gap-4"
    >
      <h2 class="text-center text-2xl">
        {{ $t('pages.subscription.pay.title') }}
      </h2>
      <URadioGroup v-model="plan" :items="plans" variant="card" />

      <URadioGroup
        v-if="plan === 'recurring'"
        v-model="months"
        :items="intervals"
        :legend="$t('pages.subscription.pay.interval')"
        variant="card"
      />
      <UFormField v-else :label="$t('pages.subscription.pay.amount')">
        <UInputNumber
          v-model="francs"
          :min="1"
          :step="1"
          :format-options="{ style: 'currency', currency: CURRENCY }"
          :locale="numberLocale"
        />
      </UFormField>

      <URadioGroup
        v-if="methods.length"
        v-model="method"
        :items="methods"
        :legend="$t('pages.subscription.pay.method')"
        variant="card"
      />
      <p v-else class="text-muted">
        {{ $t('pages.subscription.pay.noMethod') }}
      </p>

      <UButton
        block
        :loading="paying"
        :disabled="!methods.some((m) => m.value === method)"
        @click="pay"
      >
        {{ $t('pages.subscription.pay.submit', { amount: money(amount) }) }}
      </UButton>

      <UCard v-if="announced">
        <DepositInstructions :transaction-id="announced" />
      </UCard>
    </section>

    <section v-if="openDeposits.length" class="flex w-full flex-col gap-4">
      <h2 class="text-center text-2xl">
        {{ $t('pages.subscription.deposits.heading') }}
      </h2>
      <UCard v-for="deposit in openDeposits" :key="deposit.id">
        <div class="flex items-center justify-between gap-4">
          <div>
            <p>{{ depositTitle(deposit) }}</p>
            <p class="text-muted text-sm">
              {{
                $t('pages.subscription.deposits.updated', {
                  date: formatDate(deposit.updatedOn),
                })
              }}
            </p>
          </div>
          <UButton
            color="error"
            variant="soft"
            :loading="cancelling === deposit.id"
            @click="cancel(deposit.id)"
          >
            {{ $t('pages.subscription.deposits.cancel') }}
          </UButton>
        </div>
        <DepositInstructions
          :transaction-id="deposit.transactionId"
          class="mt-4"
        />
      </UCard>
    </section>
    -->
  </div>
</template>
