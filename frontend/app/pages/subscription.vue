<script setup lang="ts">
import type { Instructions } from '~/components/deposit/InstructionsModal.vue'
import type { deposits } from '~/lib/client'
import { authenticatedClient, loggedOut } from '~/lib/session'
import { MONTHLY_PRICE, type PaymentMethodName } from '~/lib/shared'
import { buildStore, manageStoreSubscription } from '~/lib/store'
import { subscription } from '~/lib/subscription'

const localePath = useLocalePath()
const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()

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
  const date = paidUntil.toLocaleDateString(localeProperties.value.language)

  if (paidUntil.getTime() > Date.now()) {
    return {
      icon: 'material-symbols:check-circle-outline-rounded',
      color: 'success' as const,
      label: t('pages.subscription.status.paidUntil', { date }),
    }
  }

  return {
    icon: subscription.value.active
      ? 'material-symbols:warning-outline-rounded'
      : 'material-symbols:cloud-off-outline-rounded',
    color: subscription.value.active
      ? ('warning' as const)
      : ('error' as const),
    label: t('pages.subscription.status.expiredOn', { date }),
  }
})

// the store apps sell only the store's subscription here. Google and Apple forbid showing any other way to pay
const paymentsOff = computed(
  () => !buildStore && subscription.value?.providers.length === 0,
)

const price = computed(() =>
  (MONTHLY_PRICE / 100).toLocaleString(numberLocale.value, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }),
)

/**
 * Store managing the user's subscription, when it isn't this build's store. Null otherwise
 */
const otherStore = computed(() => {
  const store = subscription.value?.store
  return store && store !== buildStore ? store : null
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
    <USkeleton v-if="!status && !loggedOut" class="mx-auto mt-2 h-6 w-48" />
    <template v-else>
      <template v-if="status">
        <h4 class="mt-6 text-center">
          {{ t('pages.subscription.status.title') }}
        </h4>
        <div class="relative flex items-center" v-if="!paymentsOff">
          <UBadge
            :icon="status.icon"
            :color="status.color"
            :label="status.label"
            variant="soft"
            size="xl"
            class="mt-1 rounded-full px-3 py-1.5"
            :ui="{ leadingIcon: 'size-4' }"
          />
          <IconButton
            v-if="pending?.length"
            :label="t('pages.subscription.pending')"
            square
            color="neutral"
            variant="soft"
            icon="material-symbols:receipt-long-outline-rounded"
            class="absolute -right-11 bottom-0"
            @click="showingPending = true"
          />
        </div>

        <UAlert
          v-else
          icon="material-symbols:info-outline-rounded"
          color="neutral"
          variant="subtle"
          :title="t('pages.subscription.paymentsOff.title')"
          :description="t('pages.subscription.paymentsOff.description')"
          class="mt-1 max-w-sm"
        />
        <UAlert
          v-if="otherStore"
          icon="material-symbols:info-outline-rounded"
          color="neutral"
          variant="subtle"
          :description="t(`pages.subscription.managedInStore.${otherStore}`)"
          class="mt-3 max-w-sm"
        />
        <UButton
          v-if="
            buildStore &&
            subscription!.paid &&
            subscription!.store === buildStore
          "
          variant="soft"
          class="mt-6"
          icon="material-symbols:open-in-new-rounded"
          @click="manageStoreSubscription"
          >{{ t(`pages.subscription.offer.manage.${buildStore}`) }}</UButton
        >
        <!-- the paywall only shows once the account can't read its data. Until then, users of the store apps subscribe here -->
        <div
          v-if="buildStore && !subscription!.paid"
          class="mt-6 flex w-full flex-col items-center xl:mt-12"
        >
          <SubscriptionStoreOffer />
        </div>
      </template>
      <SubscriptionOffer
        v-if="!buildStore && (!subscription?.lifetime || paymentsOff)"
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
          :to="{
            path: localePath('/signup'),
            query: { redirect: localePath('/subscription') },
          }"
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
  <DepositResult />
  <SubscriptionOfflineModal v-model:open="switchingOffline" />
</template>
