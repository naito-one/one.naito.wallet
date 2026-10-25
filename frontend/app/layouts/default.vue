<script setup lang="ts">
import { pg } from '~/db/database'
import { session } from '~/lib/session'

// `<DevOnly>` only renders under the dev server, so a deployed dev build checks its environment instead
const showDevTools = useIsDev()

const { t, localeProperties } = useI18n()
const route = useRoute()

const openRepl = ref(false)

/**
 * Show or hide the PGlite REPL
 *
 * We load it on first open, because its editor is larger than the whole app
 */
async function toggleRepl() {
  if (!openRepl.value) {
    // @ts-ignore
    await import('@electric-sql/pglite-repl/webcomponent')
  }
  openRepl.value = !openRepl.value
}

useHead({
  // the title is the translated page name, at key "pages.<page>.<page>"
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${$t(`pages.${route.name?.toString()}.${route.name?.toString()}`)} | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})
</script>
<template>
  <main class="flex min-h-screen w-full flex-col pb-12">
    <header
      class="fixed top-0 left-0 z-20 flex w-full items-center justify-between gap-6 p-6"
    >
      <SettingsAccessibilityVertical />
      <BusyIndicator class="ms-auto" />
      <NavLogout v-if="session" />
      <NavLogin v-else />
    </header>
    <slot />
    <details v-if="showDevTools">
      <summary @click="toggleRepl">Open REPL</summary>
      <pglite-repl v-if="openRepl" class="flex h-96" :pg="pg" />
    </details>
    <NavBar />
  </main>
  <UnlockModal />
  <LogoutModal />
</template>
