<script setup lang="ts">
import { pg } from '~/db/database'
import { session } from '~/lib/session'

// `<DevOnly>` is stripped from the markup unless the build is the dev server, so the dev deployment gates on the environment it was built for instead
const showDevTools = import.meta.appEnv !== 'prod'

const { t, localeProperties } = useI18n()
const route = useRoute()

const openRepl = ref(false)

/**
 * The REPL brings its own editor, which is larger than the whole app, so it is fetched when it is first opened rather than with the page
 */
async function toggleRepl() {
  if (!openRepl.value) {
    // @ts-ignore
    await import('@electric-sql/pglite-repl/webcomponent')
  }
  openRepl.value = !openRepl.value
}

useHead({
  // use translated page name in title, using the common pattern "pages.pageName.pageName"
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
