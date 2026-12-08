<script setup lang="ts">
import {
  buildStore,
  buySubscription,
  claimStorePurchases,
  freeTrial,
  storePlans,
  type StorePlan,
} from '~/lib/store'
import { subscription } from '~/lib/subscription'

/**
 * True while a purchase or a restore runs. The page disables its other buttons meanwhile
 */
const buying = defineModel<boolean>('buying', { default: false })

const { t } = useI18n()
const toast = useToast()
const failed = useErrorToast()

/**
 * Key of the text saying how often a plan renews, by the unit of its period
 */
const RECURRENCE_KEYS = {
  day: 'daily',
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
} as const

/**
 * The plans of the subscription as the store sells them, shortest period first. Empty until the store answers, or if it doesn't sell any
 */
const plans = shallowRef<StorePlan[]>([])
/**
 * The plan the user picked. The longest by default
 */
const plan = shallowRef<StorePlan | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    plans.value = await storePlans()
    plan.value = plans.value.at(-1) ?? null
  } catch (err) {
    failed(t('components.subscriptionStoreOffer.productFailed'), err)
  } finally {
    loading.value = false
  }
})

// the server can't read this build's store, so nothing bought here would count
const paymentsOff = computed(
  () => subscription.value?.stores.includes(buildStore!) === false,
)

/**
 * Get how often `plan` renews, such as "Every 3 months". Empty if the store doesn't say
 */
function recurrence(plan: StorePlan): string {
  const period = plan.base.subscriptionPeriod
  if (!period?.unitString || period.unitString === 'unknown') {
    return ''
  }
  return t(
    `general.recurrences.${RECURRENCE_KEYS[period.unitString]}`,
    period.numberOfUnits,
  )
}

/**
 * Get the text naming the free trial `plan` starts with, such as "3 days free". Empty if it has none
 */
function trial(plan: StorePlan): string {
  const period = freeTrial(plan)?.subscriptionPeriod
  const days =
    period?.unitString === 'day'
      ? period.numberOfUnits
      : period?.unitString === 'week'
        ? period.numberOfUnits * 7
        : 0
  return days ? t('general.freeTrial', days) : ''
}

const planItems = computed(() =>
  plans.value.map((item) => ({
    label: recurrence(item),
    description: item.base.priceString,
    value: item.base.identifier,
  })),
)

/**
 * Identifier of the plan the user picked, for the radio group
 */
const planId = computed({
  get: () => plan.value?.base.identifier,
  set: (id) => {
    plan.value = plans.value.find((item) => item.base.identifier === id) ?? null
  },
})

function warnOtherAccount(result: string | undefined) {
  if (result === 'other_account') {
    toast.add({
      title: t('general.storeOtherAccount.title'),
      description: t('general.storeOtherAccount.description'),
      color: 'warning',
      icon: 'material-symbols:warning-outline-rounded',
      duration: 0,
    })
  }
}

async function buy() {
  if (buying.value || !plan.value) {
    return
  }
  buying.value = true
  try {
    warnOtherAccount(await buySubscription(plan.value))
  } catch (err) {
    failed(t('components.subscriptionStoreOffer.buyFailed'), err)
  } finally {
    buying.value = false
  }
}

/**
 * Send the server the subscriptions the store account holds, for a user who bought the subscription on another device
 */
async function restore() {
  if (buying.value) {
    return
  }
  buying.value = true
  try {
    const result = await claimStorePurchases()
    if (result === 'none') {
      toast.add({
        title: t(
          `components.subscriptionStoreOffer.nothingRestored.${buildStore}`,
        ),
        color: 'neutral',
        icon: 'material-symbols:info-outline-rounded',
      })
    }
    warnOtherAccount(result)
  } catch (err) {
    failed(t('components.subscriptionStoreOffer.buyFailed'), err)
  } finally {
    buying.value = false
  }
}
</script>
<template>
  <SubscriptionOffer
    :amount="plan?.base.priceString"
    :recurrence="plan ? recurrence(plan) : undefined"
    :tag-line="
      plans.length > 1 ? undefined : $t('components.subscriptionOffer.tagline')
    "
  >
    <URadioGroup
      v-if="plans.length > 1"
      v-model="planId"
      :items="planItems"
      variant="card"
      indicator="hidden"
      orientation="horizontal"
      class="mt-6"
      :ui="{ fieldset: 'grid grid-cols-2' }"
    />
    <p v-if="plan && trial(plan)" class="text-primary mt-6 font-medium">
      {{ trial(plan) }}
    </p>
    <p class="text-muted mt-6 text-sm">
      {{ t(`components.subscriptionStoreOffer.renewal.${buildStore}`) }}
    </p>
    <UButton
      block
      class="mt-6"
      :loading="loading || buying"
      :disabled="paymentsOff || (!loading && !plan)"
      @click="buy"
      >{{
        plan && trial(plan)
          ? t('components.subscriptionStoreOffer.startTrial')
          : t('components.subscriptionStoreOffer.subscribe')
      }}</UButton
    >
  </SubscriptionOffer>
  <UButton
    block
    variant="soft"
    color="neutral"
    class="mt-3 max-w-sm"
    :disabled="buying"
    @click="restore"
    >{{ t('components.subscriptionStoreOffer.restore') }}</UButton
  >
</template>
