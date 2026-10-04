<script setup lang="ts">
import { pg } from '~/db/database'
import type { NavigationMenuItem } from '@nuxt/ui'
import '@electric-sql/pglite-repl/webcomponent'

const runtimeConfig = useRuntimeConfig()
const { t, localeProperties } = useI18n()
const route = useRoute()

const openRepl = ref(false)

const walletId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : undefined,
)
const basePath = computed(() => `/wallets/${walletId.value}`)

const routeName = computed(() => route.name?.toString())

// TODO: add actual wallet name to chunks of page name
useHead({
  // use translated page name in title, using the common pattern "pages.pageName.pageName"
  // don't show the page name of it's the overview page
  titleTemplate: (titleChunk) => {
    return titleChunk
      ? `${routeName.value === 'wallets-id' ? '' : $t(`pages.${routeName.value}.${routeName.value}`) + ' | '}My personal Wallet | ${t('nuxtSiteConfig.name')}`
      : t('nuxtSiteConfig.name')
  },
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})

const open = ref(true)

const base = computed(() => [
  {
    rel: '',
    icon: 'material-symbols:team-dashboard-outline',
  },
  {
    rel: 'accounts',
    icon: 'material-symbols:account-balance-outline-rounded',
  },
  {
    rel: 'records',
    icon: 'material-symbols:receipt-long-outline-rounded',
  },
  {
    rel: 'statistics',
    icon: 'material-symbols:analytics-outline-rounded',
  },
  {
    rel: 'planned',
    icon: 'material-symbols:inbox-outline-rounded',
  },
  {
    rel: 'debts',
    icon: 'material-symbols:handshake-outline-rounded',
  },
  {
    rel: 'categories',
    icon: 'material-symbols:category-outline-rounded',
  },
  {
    rel: 'labels',
    icon: 'material-symbols:label-outline-rounded',
  },
])

const items = computed<NavigationMenuItem[]>(() =>
  base.value.map((x) => ({
    href: `${basePath.value}/${x.rel}`,
    label: t(
      `pages.wallets-id${x.rel ? '-' + x.rel : ''}.wallets-id${x.rel ? '-' + x.rel : ''}`,
    ),
    icon: x.icon,
  })),
)
</script>
<template>
  <div class="flex">
    <USidebar
      v-model:open="open"
      class="z-100"
      :style="{ '--sidebar-width': '18rem' }"
    >
      <ul>
        <li v-for="item in items">
          <UButton
            :icon="item.icon"
            :to="item.href"
            active-color="secondary"
            color="neutral"
            variant="ghost"
            class="m-2 flex items-center rounded-lg p-3 transition-[background-position,color]"
          >
            {{ item.label }}
          </UButton>
        </li>
      </ul>

      <SettingsAccessibilityHorizontal class="px-6" />

      <div class="mt-auto mb-6 flex items-center justify-center">
        <Icon
          name="material-symbols:account-balance-wallet-outline"
          class="mr-1 text-lg"
        />
        <p>{{ $t('nuxtSiteConfig.name') }}</p>
        <p class="ml-2 font-mono text-xs">
          v{{ runtimeConfig.public.appVersion }}
        </p>
      </div>
    </USidebar>
    <main class="relative flex min-h-screen grow flex-col pb-14">
      <header
        class="fixed top-0 left-0 z-20 flex w-full items-center justify-between gap-6 p-6"
      >
        <UButton
          icon="material-symbols:menu-rounded"
          square
          color="neutral"
          variant="soft"
          aria-label="Toggle sidebar"
          @click="open = !open"
        />

        <UTooltip text="Back to wallets overview">
          <UButton
            icon="material-symbols:home-outline-rounded"
            square
            color="neutral"
            variant="soft"
            href="/"
          />
        </UTooltip>
      </header>
      <div class="m-6 flex h-9 items-center justify-center">
        <!-- TODO: actual wallet name -->
        <h1 class="text-center">My personal Wallet</h1>
      </div>
      <slot />
      <!-- TODO: remove when dev is done -->
      <details>
        <summary @click="openRepl = !openRepl">Open REPL</summary>
        <pglite-repl v-if="openRepl" class="flex h-96" :pg="pg" />
      </details>
    </main>
  </div>
  <UnlockModal />
  <LogoutModal />
</template>
