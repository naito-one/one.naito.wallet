<script setup lang="ts">
import { buildStore } from '~/lib/store'

definePageMeta({
  layout: 'logged-out',
})

// only the store apps lock the user out until they subscribe
if (!buildStore) {
  await navigateTo('/subscription', { replace: true })
}

const { t } = useI18n()
const naitoOne = useNaitoOne()
const { onLogout } = useLogout()
const deleting = ref(false)
const buying = ref(false)
</script>
<template>
  <!-- placed like the default layout's header -->
  <header
    class="pointer-events-none fixed top-[env(safe-area-inset-top)] left-0 z-20 flex items-center p-6 *:pointer-events-auto"
  >
    <SettingsAccessibilityVertical />
  </header>
  <div
    class="flex w-full grow flex-col items-center gap-3 p-7 pt-16 text-center sm:mx-auto sm:max-w-md"
  >
    <h3 class="text-toned font-header mb-3 text-center text-xl">
      {{ t('pages.paywall.paywall') }}
    </h3>
    <SubscriptionStoreOffer v-model:buying="buying" />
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
        :to="naitoOne('terms')"
        target="_blank"
        >{{ t('pages.paywall.terms') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne('privacy')"
        target="_blank"
        >{{ t('pages.paywall.privacy') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne('storeSubscriptions')"
        target="_blank"
        >{{ t('pages.paywall.storeSubscriptions') }}</ULink
      >
      <ULink
        class="text-primary underline"
        :to="naitoOne('support')"
        target="_blank"
        >{{ t('pages.paywall.support') }}</ULink
      >
    </div>
  </div>
  <LogoutModal />
  <SettingsDeleteAccountModal v-model:open="deleting" />
</template>
