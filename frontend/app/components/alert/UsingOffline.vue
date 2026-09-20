<script setup lang="ts">
import { lockedSession, session } from '~/lib/session'

// a locked session is unlocked in place, see layouts/default.vue
const usingOffline = !session.value && !lockedSession.value
const dismissed = ref(false)
</script>
<template>
  <UAlert
    v-if="usingOffline && !dismissed"
    title="Free offline version notice"
    color="neutral"
    variant="soft"
    close
    @update:open="dismissed = true"
  >
    <template #description>
      You are using the offline version of Naito Wallet, which is and will
      forever stay
      <ULink
        class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
        ><UIcon name="material-symbols:open-in-new-rounded" />free and open
        source</ULink
      >. There are zero missing or limited features, except for the inability to
      sync and share your wallets. If you would like to enable real-time
      end-to-end encrypted syncing as well as support the people behind Naito
      Wallet, consider
      <ULink
        class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
        ><UIcon name="material-symbols:open-in-new-rounded" /> creating an
        account</ULink
      >
      !
    </template>
  </UAlert>
</template>
