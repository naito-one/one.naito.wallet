<script setup lang="ts">
import type { Instructions } from '~/components/deposit/InstructionsModal.vue'
import type { deposits } from '~/lib/client'
import { authenticatedClient, lockedSession, session } from '~/lib/session'
import { naitoOne } from '~/lib/naitoOne'
import { MONTHLY_PRICE, type PaymentMethodName } from '~/lib/shared'
import { subscription } from '~/lib/subscription'

const localePath = useLocalePath()
const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'), { replace: true })
}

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

const paymentsOff = computed(() => subscription.value?.payments === false)

const priceFormatted = computed(() =>
  (MONTHLY_PRICE / 100).toLocaleString(numberLocale.value, {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }),
)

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
  try {
    pending.value = (await client.deposits.list()).deposits
  } catch (err) {
    failed(t('pages.subscription.loadPendingFailed'), err)
  }
}

onMounted(loadPending)
// a credited payment changes the subscription, and also deletes or moves its deposit
watch(subscription, loadPending)

function onCreated(method: PaymentMethodName, deposit: deposits.DepositView) {
  pending.value = [...(pending.value ?? []), deposit]
  // btcpay is not implemented yet, so it has no instructions to show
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
    <USkeleton v-if="!status" class="mx-auto mt-2 h-6 w-48" />
    <template v-else>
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
      <section
        v-if="!subscription!.lifetime || paymentsOff"
        :inert="paymentsOff"
        class="border-accented dark:bg-elevated mt-6 w-full max-w-sm rounded-xl border p-6 xl:mt-12"
        :class="paymentsOff ? 'opacity-50' : ''"
      >
        <h4 class="mb-1 text-2xl font-medium">
          {{ t('pages.subscription.offer.tagline') }}
        </h4>
        <p>
          <span class="text-highlighted text-4xl font-bold">{{
            priceFormatted
          }}</span
          ><span class="text-muted text-2xl">{{
            t('pages.subscription.offer.perMonth')
          }}</span>
        </p>
        <p class="text-dimmed text-sm">
          {{ t('pages.subscription.offer.note') }}
        </p>
        <div class="border-accented my-6 w-full border-t"></div>
        <ul class="flex flex-col gap-1.5">
          <li class="text-muted flex items-center gap-1.5">
            <UIcon
              name="material-symbols:account-balance-wallet-outline"
            /><span>{{ t('pages.subscription.offer.freeFeatures') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:domino-mask-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.zeroTrust') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:encrypted-outline-rounded"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.e2ee') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:sync-alt-rounded"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.sync') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:share-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.share') }}</span>
          </li>
          <li class="flex items-center gap-1.5">
            <UIcon
              name="material-symbols:database-outline"
              class="wallet-primary"
            /><span>{{ t('pages.subscription.offer.storage') }}</span
            ><IconLink
              :label="t('pages.subscription.offer.storageDetails')"
              class="flex size-6 items-center justify-center"
              :to="naitoOne.storageLimit"
              target="_blank"
              ><UIcon name="material-symbols:info-outline-rounded"
            /></IconLink>
          </li>
        </ul>
        <UButton
          variant="soft"
          block
          class="mt-6"
          :disabled="paymentsOff"
          @click="makingDeposit = true"
          >{{ t('pages.subscription.offer.addTime') }}</UButton
        >
      </section>
      <UTooltip arrow :text="t('pages.subscription.switchOfflineTooltip')">
        <UButton
          variant="outline"
          color="neutral"
          class="mt-6 xl:mt-12"
          icon="material-symbols:cloud-off-outline-rounded"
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
