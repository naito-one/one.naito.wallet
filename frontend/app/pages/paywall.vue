<script setup lang="ts">
import { naitoOne } from '~/lib/naitoOne'
import { buildStore } from '~/lib/store'
import { subscription } from '~/lib/subscription'

definePageMeta({
  layout: 'logged-out',
})

// only the store apps lock the user out until they subscribe
if (!buildStore) {
  await navigateTo('/subscription', { replace: true })
}

const { t } = useI18n()
const { onLogout } = useLogout()
const deleting = ref(false)
const { plans, plan, loading, buying, buy, restore, recurrence, trial } =
  useStorePurchase()

// the server can't read this build's store, so nothing bought here would count
const paymentsOff = computed(
  () => subscription.value?.stores.includes(buildStore!) === false,
)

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
</script>
<template>
  <!-- placed like the default layout's header -->
  <header
    class="fixed top-[env(safe-area-inset-top)] left-0 z-20 flex items-center p-6"
  >
    <SettingsAccessibilityVertical />
  </header>
  <div
    class="flex w-full grow flex-col items-center gap-3 p-7 pt-16 text-center sm:mx-auto sm:max-w-md"
  >
    <h3 class="text-toned font-header mb-3 text-center text-xl">
      {{ t('pages.paywall.paywall') }}
    </h3>
    <SubscriptionOffer
      :amount="plan?.base.priceString"
      :recurrence="plan ? recurrence(plan) : undefined"
      :tag-line="
        plans.length > 1
          ? undefined
          : $t('components.subscriptionOffer.tagline')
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
        {{ t(`pages.paywall.renewal.${buildStore}`) }}
      </p>
      <UButton
        block
        class="mt-6"
        :loading="loading || buying"
        :disabled="paymentsOff || (!loading && !plan)"
        @click="buy"
        >{{
          plan && trial(plan)
            ? t('pages.paywall.startTrial')
            : t('pages.paywall.subscribe')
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
      >{{ t('pages.paywall.restore') }}</UButton
    >
    <UButton
      block
      variant="soft"
      color="neutral"
      icon="material-symbols:logout-rounded"
      class="max-w-sm"
      :disabled="buying"
      @click="onLogout"
      >{{ t('general.logout') }}</UButton
    >
    <!-- the wallets made without an account are in the account now, and a user who doesn't subscribe still takes them with them -->
    <WalletExportAll
      :label="$t('general.recoverData')"
      block
      variant="soft"
      color="neutral"
      class="max-w-sm"
      :disabled="buying"
    />
    <!-- Apple wants account deletion reachable in the app, and the paywall is all a locked account reaches -->
    <UButton
      block
      variant="ghost"
      color="error"
      icon="material-symbols:delete-outline-rounded"
      class="max-w-sm"
      :disabled="buying"
      @click="deleting = true"
      >{{ t('pages.paywall.deleteAccount') }}</UButton
    >
    <div class="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
      <ULink
        class="text-primary underline"
        :to="naitoOne.terms"
        target="_blank"
        >{{ t('pages.paywall.terms') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne.privacy"
        target="_blank"
        >{{ t('pages.paywall.privacy') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne.storeSubscriptions"
        target="_blank"
        >{{ t('pages.paywall.storeSubscriptions') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne.support"
        target="_blank"
        >{{ t('pages.paywall.support') }}</ULink
      >
    </div>
  </div>
  <LogoutModal />
  <SettingsDeleteAccountModal v-model:open="deleting" />
</template>
