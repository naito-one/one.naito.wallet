<script setup lang="ts">
import type { Instructions } from '~/components/deposit/InstructionsModal.vue'
import type { deposits } from '~/lib/client'
import { authenticatedClient, loggedOut } from '~/lib/session'
import { MONTHLY_PRICE, type PaymentMethodName } from '~/lib/shared'
import { buildStore, manageStoreSubscription } from '~/lib/store'
import { subscription, unpaid } from '~/lib/subscription'

const localePath = useLocalePath()
const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()

// an account that never paid has no status worth showing, only the offer
const status = computed(() => {
  if (!subscription.value?.paidUntil) {
    return null
  }

  const paidUntil = new Date(subscription.value.paidUntil)
  const date = paidUntil.toLocaleDateString(localeProperties.value.language)

  if (paidUntil.getTime() > Date.now()) {
    return {
      color: 'primary' as const,
      icon: 'material-symbols:check-circle-outline-rounded',
      class: 'bg-primary/10 text-primary',
      label: t('pages.subscription.status.paidUntil', { date }),
    }
  }

  if (subscription.value.active) {
    return {
      color: 'warning' as const,
      icon: 'material-symbols:warning-outline-rounded',
      class: 'bg-warning/10 text-warning',
      label: t('pages.subscription.status.expiredOn', { date }),
    }
  }

  return {
    color: 'error' as const,
    icon: 'material-symbols:cloud-off-outline-rounded',
    class: 'bg-error/10 text-error',
    label: t('pages.subscription.status.expiredOn', { date }),
  }
})

// the store apps sell only the store's subscription here. Google and Apple forbid showing any other way to pay
const paymentsOff = computed(
  () => !buildStore && subscription.value?.providers.length === 0,
)

// we only show the offer to an account that never paid or stopped syncing. An account still syncing gets a button to add time instead
const offering = computed(
  () =>
    !buildStore &&
    (loggedOut.value ||
      paymentsOff.value ||
      !subscription.value?.paidUntil ||
      !subscription.value.active),
)

// the paywall only shows once the account can't read its data. Until then, users of the store apps subscribe here
const storeOffering = computed(() => Boolean(buildStore) && unpaid.value)

const price = computed(() =>
  (MONTHLY_PRICE / 100).toLocaleString(numberLocale.value, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }),
)

/**
 * Note about the user's store subscription. Null when there is nothing to say beyond this build's manage button
 */
const storeNote = computed(() => {
  const store = subscription.value?.store
  if (!store) {
    return null
  }
  if (subscription.value?.renews === false) {
    return t(`pages.subscription.cancelledInStore.${store}`)
  }
  if (store !== buildStore) {
    return t(`pages.subscription.managedInStore.${store}`)
  }
  return null
})

const makingDeposit = ref(false)
const switchingOffline = ref(false)
const showingPending = ref(false)
const instructions = ref<Instructions | null>(null)

const client = authenticatedClient()
const failed = useErrorToast()

/**
 * The user's deposits. Null until the server answers
 */
const pending = ref<deposits.DepositView[] | null>(null)

async function loadPending() {
  if (loggedOut.value) {
    return
  }
  try {
    pending.value = (await client.deposits.list()).deposits
  } catch (err) {
    failed(t('pages.subscription.loadPendingFailed'), err)
  }
}

// a store build takes no deposits
if (!buildStore) {
  onMounted(loadPending)
  // a credited payment changes the subscription, and also deletes or moves its deposit
  watch(subscription, loadPending)
}

function onCreated(method: PaymentMethodName, deposit: deposits.DepositView) {
  pending.value = [...(pending.value ?? []), deposit]
  // every other method sends the payer to its provider's page instead
  if (method === 'iban' || method === 'cash') {
    instructions.value = { method, deposit }
  }
}

function onCancelled(id: string) {
  pending.value = pending.value?.filter((deposit) => deposit.id !== id) ?? null
  if (!pending.value?.length) {
    showingPending.value = false
  }
}
</script>
<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <h2 class="text-center text-2xl">
      {{ t('pages.subscription.subscription') }}
    </h2>
    <h3 class="text-muted mt-2 text-center text-lg">
      {{ t('pages.subscription.description') }}
    </h3>
    <!-- TODO: actual skeleton -->
    <USkeleton
      v-if="!subscription && !loggedOut"
      class="mx-auto mt-2 h-6 w-48"
    />
    <template v-else>
      <template v-if="subscription">
        <UAlert
          v-if="paymentsOff"
          icon="material-symbols:info-outline-rounded"
          color="info"
          variant="subtle"
          :title="t('pages.subscription.paymentsOff.title')"
          :description="t('pages.subscription.paymentsOff.description')"
          class="mt-6 max-w-sm"
        />
        <div
          v-else-if="status"
          class="mt-6 flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl p-6 text-center"
          :class="status.class"
        >
          <UIcon :name="status.icon" class="size-12" />
          <p class="text-highlighted text-xl font-medium">
            {{ status.label }}
          </p>
          <UButton
            v-if="!offering && !buildStore"
            variant="solid"
            class="mt-2"
            :color="status.color"
            @click="makingDeposit = true"
            block
            >{{ t('pages.subscription.offer.addTime') }}</UButton
          >
        </div>
        <UButton
          v-if="pending?.length"
          variant="soft"
          color="neutral"
          class="mt-3"
          icon="material-symbols:receipt-long-outline-rounded"
          @click="showingPending = true"
          >{{ t('pages.subscription.pending') }}</UButton
        >
        <UAlert
          v-if="storeNote"
          icon="material-symbols:info-outline-rounded"
          color="info"
          variant="subtle"
          :description="storeNote"
          class="mt-3 max-w-sm"
        />
        <UButton
          v-if="
            buildStore && subscription.paid && subscription.store === buildStore
          "
          variant="soft"
          class="mt-6"
          icon="material-symbols:open-in-new-rounded"
          @click="manageStoreSubscription"
          >{{ t(`pages.subscription.offer.manage.${buildStore}`) }}</UButton
        >
        <div
          v-if="storeOffering"
          class="mt-6 flex w-full flex-col items-center xl:mt-12"
        >
          <SubscriptionStoreOffer />
        </div>
      </template>
      <SubscriptionOffer
        v-if="offering"
        :inert="paymentsOff"
        :amount="price"
        :period="t('pages.subscription.offer.perMonth')"
        free-features
        :tag-line="$t('components.subscriptionOffer.tagline')"
        class="mt-6 xl:mt-12"
        :class="paymentsOff ? 'opacity-50' : ''"
      >
        <UButton
          v-if="loggedOut"
          variant="soft"
          block
          class="mt-6"
          to="/signup"
          >{{ t('pages.signup.signup') }}</UButton
        >
        <UButton
          v-else
          variant="soft"
          block
          class="mt-6"
          :disabled="paymentsOff"
          @click="makingDeposit = true"
          >{{ t('pages.subscription.offer.addTime') }}</UButton
        >
      </SubscriptionOffer>
      <p
        v-if="offering || storeOffering"
        class="text-dimmed mt-3 max-w-sm text-center text-sm"
      >
        {{ t('pages.subscription.disclaimer') }}
      </p>
      <!-- the store apps always need an account -->
      <UTooltip
        v-if="!buildStore"
        arrow
        :text="t('pages.subscription.switchOfflineTooltip')"
      >
        <UButton
          variant="outline"
          color="neutral"
          class="mt-6 xl:mt-12"
          icon="material-symbols:cloud-off-outline-rounded"
          :disabled="loggedOut"
          @click="switchingOffline = true"
          >{{ t('general.switchOffline') }}</UButton
        >
      </UTooltip>
    </template>
  </div>
  <DepositModal v-model:open="makingDeposit" @created="onCreated" />
  <DepositPendingModal
    v-model:open="showingPending"
    :deposits="pending ?? []"
    @instructions="instructions = $event"
    @cancelled="onCancelled"
  />
  <DepositInstructionsModal v-model="instructions" />
  <DepositResult @cancelled="loadPending" />
  <SubscriptionOfflineModal v-model:open="switchingOffline" />
</template>
