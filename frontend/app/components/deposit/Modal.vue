<script setup lang="ts">
import type { RadioGroupItem, SelectItem } from '@nuxt/ui'
import { useEventListener } from '@vueuse/core'
import { DateTime, Duration } from 'luxon'
import type { Component } from 'vue'
import z from 'zod'
import { formatMoney } from '~/lib/money'
import {
  extendedPaidUntil,
  MONTHLY_PRICE,
  paidTime,
  PAYMENT_METHODS,
  PAYREXX_MINIMUM,
  RECURRING_INTERVALS,
  type PaymentMethodName,
} from '~/lib/shared'
import type { deposits } from '~/lib/client'
import { authenticatedClient } from '~/lib/session'
import {
  refreshSubscription,
  rememberOrder,
  subscription,
} from '~/lib/subscription'
import { btcpayCheckout, payrexxCheckout, runAfterRedraw } from '~/utils'
import Iban from './method/iban.vue'
import Twint from './method/twint.vue'
import Visa from './method/visa.vue'
import Mastercard from './method/mastercard.vue'
import AmericanExpress from './method/american-express.vue'
import Alipay from './method/alipay.vue'
import WechatPay from './method/wechat-pay.vue'
import Btcpay from './method/btcpay.vue'
import Cash from './method/cash.vue'
import type { Notice } from './Status.vue'

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const emit = defineEmits<{
  /**
   * A deposit that must be made by hand was created
   */
  created: [method: PaymentMethodName, deposit: deposits.DepositView]
}>()

const client = authenticatedClient()

const { t, locale, localeProperties } = useI18n()
const failed = useErrorToast()
const numberLocale = useNumberLocale()

const types = computed<RadioGroupItem[]>(() => [
  {
    label: t('components.depositModal.oneTime.label'),
    description: t('components.depositModal.oneTime.description'),
    icon: 'material-symbols:mail-outline-rounded',
    value: 'single',
  },
  {
    label: t('components.depositModal.recurring.label'),
    description: t('components.depositModal.recurring.description'),

    icon: 'material-symbols:stacked-email-outline-rounded',
    value: 'recurring',
  },
])

const intervals = computed<SelectItem[]>(() =>
  RECURRING_INTERVALS.map((i) => ({
    label: Duration.fromObject(
      { months: i },
      { locale: localeProperties.value.language },
    ).toHuman(),
    value: i,
  })),
)

interface DisplayPaymentMethod {
  id: PaymentMethodName
  component: Component
  name: string
}

const methods = computed(
  () =>
    [
      {
        id: 'twint',
        component: Twint,
        name: t('components.depositModal.method.twint.name'),
      },
      {
        id: 'wechat-pay',
        component: WechatPay,
        name: t('components.depositModal.method.wechat-pay.name'),
      },
      {
        id: 'alipay',
        component: Alipay,
        name: t('components.depositModal.method.alipay.name'),
      },
      {
        id: 'visa',
        component: Visa,
        name: t('components.depositModal.method.visa.name'),
      },
      {
        id: 'mastercard',
        component: Mastercard,
        name: t('components.depositModal.method.mastercard.name'),
      },
      {
        id: 'american-express',
        component: AmericanExpress,
        name: t('components.depositModal.method.american-express.name'),
      },
      {
        id: 'iban',
        component: Iban,
        name: t('components.depositModal.method.iban.name'),
      },
      {
        id: 'btcpay',
        component: Btcpay,
        name: t('components.depositModal.method.btcpay.name'),
      },
      {
        id: 'cash',
        component: Cash,
        name: t('components.depositModal.method.cash.name'),
      },
    ] satisfies DisplayPaymentMethod[],
)

/**
 * Returns the reason why the method is disabled, or null if it is enabled
 */
function isMethodDisabled(id: PaymentMethodName): string | null {
  const { provider } = PAYMENT_METHODS[id]
  if (provider !== null && !subscription.value?.providers.includes(provider)) {
    return 'components.depositModal.unavailable'
  }
  if (state.type === 'recurring') {
    if (PAYMENT_METHODS[id].recurring) {
      return null
    } else {
      return 'components.depositModal.noRecurring'
    }
  } else {
    if (
      provider !== 'payrexx' ||
      (state.amount ?? 0) >= PAYREXX_MINIMUM / 100
    ) {
      return null
    } else {
      return 'components.depositModal.hasMinimum'
    }
  }
}

// Zod skips refinements once any field has failed. Without this, we only check the amount after the terms are accepted
const alwaysRefine = { when: () => true }

const formSchema = computed(() =>
  z
    .object({
      type: z.enum(['single', 'recurring']),
      amount: z.number().min(1).optional(),
      interval: z.number().optional(),
      method: z.string<PaymentMethodName>(),
      accept: z.literal<boolean>(true, { error: '' }),
    })
    .refine((data) => data.type !== 'single' || Boolean(data.amount), {
      ...alwaysRefine,
      path: ['amount'],
      error: t('validation.nonempty'),
    })
    .refine((data) => data.type !== 'recurring' || Boolean(data.interval), {
      ...alwaysRefine,
      path: ['interval'],
      error: t('validation.nonempty'),
    }),
)

type Schema = z.output<typeof formSchema.value>

// months a new payment starts on, single or recurring
const DEFAULT_MONTHS = 12

function initialState(): Schema {
  return {
    type: 'single',
    amount: (DEFAULT_MONTHS * MONTHLY_PRICE) / 100,
    interval: DEFAULT_MONTHS,
    method: 'iban',
    accept: false,
  }
}

const state = reactive<Schema>(initialState())
useRevalidatedForm(state)

const amountCentimes = computed(() => Math.round((state.amount ?? 0) * 100))

// the server also adds a few random days. We can't know them, so we show the earliest date
const nextExpiration = computed(() => {
  const paidUntil = subscription.value?.paidUntil
  return DateTime.fromJSDate(
    extendedPaidUntil(
      paidUntil ? new Date(paidUntil) : null,
      paidTime(amountCentimes.value),
      0,
    ),
    { zone: 'utc' },
  )
    .setLocale(localeProperties.value.language!)
    .toISODate()
})

const timeAddedHuman = computed(() =>
  paidTime(amountCentimes.value)
    .reconfigure({ locale: localeProperties.value.language })
    .toHuman({ showZeros: false }),
)

const nextBilled = computed(() =>
  DateTime.now()
    .plus({ months: state.interval ?? 0 })
    .setLocale(localeProperties.value.language!)
    .toISODate(),
)

const billedAmount = computed(() =>
  formatMoney(
    ((state.interval ?? 0) * MONTHLY_PRICE) / 100,
    'CHF',
    2,
    numberLocale.value,
  ),
)

function reset() {
  Object.assign(state, initialState())
}

watch(open, reset)

const touch = useTouch()

/**
 * The payment method whose tooltip is open. On touch, a tooltip never opens by itself. We open it when the user taps a disabled method, to show why it is disabled
 */
const tooltipMethod = ref<PaymentMethodName | null>(null)

function setMethod(id: PaymentMethodName) {
  if (!isMethodDisabled(id)) {
    state.method = id
  } else if (touch.value) {
    tooltipMethod.value = id
  }
}

const busy = ref(false)

/**
 * True once we send the browser to the payment provider's page. Covers the form so the user can't submit it again while that page loads
 */
const redirecting = ref(false)

/**
 * Close the modal when the user comes back without paying, and ask the server whether a payment arrived meanwhile
 */
function onReturn() {
  if (!redirecting.value) {
    return
  }
  redirecting.value = false
  open.value = false
  void refreshSubscription()
}

// pressing Back on the provider's page can restore this page from the back/forward cache, with the redirect notice still shown
useEventListener(window, 'pageshow', (event) => {
  if (event.persisted) {
    onReturn()
  }
})
// a native app opens the provider's page in the browser, and this page stays loaded. Capacitor fires `resume` on the document when the user switches back
// we don't wait for `visibilitychange`: once Android froze the page in the background, the WebView never fires it on the way back
useEventListener(document, 'resume', onReturn)

const redirectNotice = computed<Notice>(() => ({
  title: t('components.depositModal.redirecting'),
  icon: 'material-symbols:progress-activity',
  class: 'text-primary animate-spin',
}))

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // the schema requires an interval for a recurring deposit
    const recurringInterval =
      state.type === 'recurring' ? state.interval! : null
    const amount =
      recurringInterval === null
        ? amountCentimes.value
        : recurringInterval * MONTHLY_PRICE
    // the server only learns the amount of a deposit an admin credits when it arrives
    const created = await client.deposits.create({
      recurringInterval,
      gateway: PAYMENT_METHODS[state.method].provider
        ? { method: state.method, amount }
        : undefined,
    })
    if (created.link) {
      redirecting.value = true
      await runAfterRedraw()
      rememberOrder({
        transactionId: created.deposit.transactionId,
        amount,
        recurringInterval,
        monthlyPrice: MONTHLY_PRICE,
        previousPaidUntil: subscription.value?.paidUntil ?? null,
      })
      window.location.href =
        state.method === 'btcpay'
          ? btcpayCheckout(created.link, locale.value)
          : payrexxCheckout(created.link, locale.value)
      return
    }
    emit('created', state.method, created.deposit)
    open.value = false
  } catch (err) {
    failed(t('components.depositModal.payFailed'), err)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal v-model:open="open" :title="t('pages.subscription.offer.addTime')">
    <template #body>
      <UForm
        ref="form"
        :schema="formSchema"
        :state="state"
        @submit="onSubmit"
        class="flex flex-col gap-3"
      >
        <UFormField
          required
          :label="t('components.depositModal.type')"
          name="type"
        >
          <URadioGroup
            indicator="hidden"
            orientation="vertical"
            variant="card"
            v-model="state.type"
            :items="types"
            :ui="{
              item: 'group',
              wrapper:
                'grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0 text-start',
              icon: 'row-span-2 size-6 bg-inverted group-has-data-[state=checked]:wallet-primary duration-150!',
            }"
          />
        </UFormField>
        <UFormField
          v-if="state.type === 'single'"
          required
          :label="t('components.depositModal.amount')"
          name="amount"
        >
          <NumberInput
            v-model="state.amount"
            size="xl"
            :min="1"
            :step="1"
            :step-snapping="false"
            :locale="numberLocale"
            :format-options="{
              style: 'currency',
              currency: 'CHF',
            }"
            :increment="{
              color: 'neutral',
              variant: 'ghost',
            }"
            :decrement="{
              color: 'neutral',
              variant: 'ghost',
            }"
            :ui="{ increment: 'pe-4', decrement: 'ps-4' }"
            class="w-full"
          />
          <p class="text-muted mt-2 text-center">
            {{
              t('components.depositModal.newExpiration', {
                added: timeAddedHuman,
              })
            }}
          </p>
          <p class="text-primary mt-1 text-center text-2xl">
            {{ nextExpiration }}
          </p>
        </UFormField>

        <UFormField
          v-else
          required
          :label="t('components.depositModal.interval')"
          name="interval"
        >
          <TouchSelect v-model="state.interval" :items="intervals" size="xl" />
          <p class="text-muted mt-2 text-center">
            {{
              t('components.depositModal.amountBilled', { date: nextBilled })
            }}
          </p>
          <p class="text-primary mt-1 text-center text-2xl">
            {{ billedAmount }}
          </p>
        </UFormField>

        <UFormField
          required
          :label="t('components.depositModal.method.title')"
          name="method"
        >
          <p class="text-muted w-full text-center">
            {{ t(`components.depositModal.method.${state.method}.note`) }}
          </p>
          <ul class="flex flex-wrap sm:mx-8">
            <UTooltip
              v-for="method in methods"
              arrow
              :content="{ sideOffset: -8 }"
              :open="tooltipMethod === method.id"
              :disable-closing-trigger="touch"
              @update:open="
                (open) => {
                  if (open) tooltipMethod = method.id
                  else if (tooltipMethod === method.id) tooltipMethod = null
                }
              "
              :text="
                !isMethodDisabled(method.id)
                  ? method.name
                  : `${method.name} - ${t(isMethodDisabled(method.id)!, { min: formatMoney(PAYREXX_MINIMUM / 100, 'CHF', 2, numberLocale) })}`
              "
            >
              <!-- contrast((1-t)/(1+t)), brightness(1+t). The tooltip's sideOffset of -8 cancels the 16px p-4 padding and keeps UTooltip's default 8px gap from the logo -->
              <li
                class="w-1/3 p-4 transition hover:filter-[contrast(0.818)_brightness(1.1)]"
                :class="{ 'opacity-25': isMethodDisabled(method.id) }"
                @click="setMethod(method.id)"
              >
                <div class="relative">
                  <component
                    class="block h-auto w-full"
                    :is="method.component"
                  />
                  <!-- Every method logo is a 75×48 rect with rx="6", which is 8% by 12.5% of its size -->
                  <div
                    class="ring-primary bg-primary/10 pointer-events-none absolute inset-0 rounded-[8%/12.5%] ring-2 transition dark:ring-1"
                    :class="{ 'opacity-0': state.method !== method.id }"
                  />
                </div>
              </li>
            </UTooltip>
          </ul>
        </UFormField>

        <UFormField name="accept">
          <UCheckbox required v-model="state.accept" size="xl">
            <template #label>
              <i18n-t
                scope="global"
                keypath="components.depositModal.acceptTerms.base"
                tag="span"
              >
                <template v-slot:terms>
                  <NaitoOneLink page="payment">{{
                    t('components.depositModal.acceptTerms.terms')
                  }}</NaitoOneLink>
                </template>
              </i18n-t>
            </template>
          </UCheckbox>
        </UFormField>

        <!-- the span takes the taps a disabled button ignores, so they open the tooltip -->
        <TapTooltip
          :disabled="!isMethodDisabled(state.method)"
          arrow
          :text="`${t(
            `components.depositModal.method.${state.method}.name`,
          )} - ${isMethodDisabled(state.method) ? t(isMethodDisabled(state.method)!, { min: formatMoney(PAYREXX_MINIMUM / 100, 'CHF', 2, numberLocale) }) : ''}`"
        >
          <span class="mt-3 flex">
            <UButton
              type="submit"
              block
              :loading="busy"
              :disabled="Boolean(isMethodDisabled(state.method))"
              class="disabled:pointer-events-none"
            >
              {{
                t('components.depositModal.proceed', {
                  method: t(
                    `components.depositModal.method.${state.method}.name`,
                  ),
                })
              }}
            </UButton>
          </span>
        </TapTooltip>
      </UForm>
    </template>
  </UModal>
  <DepositStatus
    v-model:open="redirecting"
    :notice="redirectNotice"
    :dismissible="false"
  />
</template>
