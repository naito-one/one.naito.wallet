<script setup lang="ts">
useRemoteLogout()
useLeavingBlocked()
useChangesRefused()
useClockAhead()

// Nuxt UI 4.11 doesn't follow the i18n locale, so its popovers and menus need the direction from us
const { localeProperties } = useI18n()
</script>
<template>
  <UApp
    :tooltip="{ ignoreNonKeyboardFocus: true }"
    :dir="localeProperties.dir === 'rtl' ? 'rtl' : 'ltr'"
  >
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
