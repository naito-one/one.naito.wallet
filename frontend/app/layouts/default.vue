<script setup lang="ts">
import { incomingFile } from '~/lib/incomingFile'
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

const routeName = computed(() => route.name?.toString())

useHead({
  // the title is the translated page name, at key "pages.<page>.<page>"
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${$t(`pages.${routeName.value}.${routeName.value}`)} | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})
</script>
<template>
  <main class="flex min-h-screen w-full flex-col pt-[env(safe-area-inset-top)]">
    <header
      class="pointer-events-none fixed top-[env(safe-area-inset-top)] left-0 z-20 flex w-full items-center justify-between gap-6 p-6 *:pointer-events-auto"
    >
      <SettingsAccessibilityVertical />
      <ClientOnly><NavFeedback /></ClientOnly>
      <!-- these show the state of the sync engine and the session. a page prerendered at build time has neither -->
      <ClientOnly>
        <BusyIndicator class="ms-auto" />
        <NavLogout v-if="session" />
        <NavLogin v-else />
        <!-- without JavaScript nobody is logged in -->
        <template #fallback>
          <div class="noscript-only"><NavLogin /></div>
        </template>
      </ClientOnly>
    </header>
    <slot />
    <details v-if="showDevTools">
      <summary @click="toggleRepl">Open REPL</summary>
      <pglite-repl v-if="openRepl" class="flex h-96" :pg="pg" />
    </details>
    <!-- it depends on the account's subscription. a page prerendered at build time has no account -->
    <ClientOnly>
      <div
        v-if="routeName !== 'subscription'"
        class="pointer-events-none sticky bottom-[calc(5rem+var(--safe-bottom))] z-10 mb-6 flex w-full justify-center"
      >
        <AlertSubscription class="pointer-events-auto mx-4 w-full sm:w-xl" />
      </div>
    </ClientOnly>
    <NavBar />
  </main>
  <!-- they use the session and the sync engine. a page prerendered at build time has neither -->
  <ClientOnly>
    <UnlockModal />
    <ImportChooserModal v-if="incomingFile" />
    <LogoutModal />
  </ClientOnly>
</template>
