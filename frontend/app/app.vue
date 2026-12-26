<script setup lang="ts">
import { unmigrated } from '~/db/database'

// these watch the sync engine and the browser. a page prerendered at build time has neither
if (import.meta.client) {
  useRemoteLogout()
  useLeavingBlocked()
  useChangesRefused()
  useClockAhead()
  useServiceWorker()
  useInAppBrowser()
}

// the browser's and the installed app's title bar match the page background, mauve-50 and mauve-900
// site.webmanifest has no theme_color on purpose. Firefox on Android would use it instead of this tag, and the manifest can hold only one colour
const colorMode = useColorMode()
useHead({
  meta: [
    {
      name: 'theme-color',
      content: () => (colorMode.value === 'dark' ? '#1d161e' : '#fafafa'),
    },
  ],
})

// on a phone or a tablet, toasts at the bottom are easy to miss
const lg = useBreakpoint('lg')

// Nuxt UI 4.11 doesn't follow the i18n locale, so its popovers and menus need the direction from us
const { localeProperties } = useI18n()
</script>
<template>
  <UApp
    :tooltip="{ ignoreNonKeyboardFocus: true }"
    :toaster="{ position: lg ? 'bottom-right' : 'top-center' }"
    :dir="localeProperties.dir === 'rtl' ? 'rtl' : 'ltr'"
  >
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator />
    <!-- a database that failed to migrate leaves the app nothing to show, and no other modal may cover the rescue -->
    <template v-if="!unmigrated">
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </template>
    <!-- the modal calls the browser's storage API, and the tips read the local database, neither of which the build-time prerender has -->
    <ClientOnly>
      <DatabaseRescueModal />
      <template v-if="!unmigrated">
        <PersistenceModal />
        <UnsupportedDeviceModal />
        <DatabaseRestoreModal />
        <TipHost />
        <PaymentUnfiledModal />
      </template>
    </ClientOnly>
  </UApp>
</template>
