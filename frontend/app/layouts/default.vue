<script setup lang="ts">
import { session } from '~/lib/session'

const { t } = useI18n()
const route = useRoute()

useHead({
  // use translated page name in title, using the common pattern "pages.pageName.pageName"
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${$t(`pages.${route.name?.toString()}.${route.name?.toString()}`)} | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
})
</script>
<template>
  <main class="flex">
    <header
      class="fixed top-0 left-0 z-20 flex w-full items-center justify-between gap-6 p-6"
    >
      <SettingsAccessibilityVertical />
      <NavLogout v-if="session" />
      <NavLogin v-else />
    </header>
    <slot />
    <UnlockModal />
    <LogoutModal />
  </main>
</template>
