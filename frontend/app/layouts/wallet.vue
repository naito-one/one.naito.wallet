<script setup lang="ts">
import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery, pg } from '~/db/database'
import * as schema from '~/db/schema'
import type { NavigationMenuItem } from '@nuxt/ui'
import { preferences, setPreferences } from '~/lib/preferences'

// `<DevOnly>` is stripped from the markup unless the build is the dev server, so the dev deployment gates on the environment it was built for instead
const showDevTools = import.meta.appEnv !== 'prod'

const runtimeConfig = useRuntimeConfig()
const { t, localeProperties } = useI18n()
const route = useRoute()
const { $sync } = useNuxtApp()
const notFound = useWalletNotFound()

// TODO: placeholder until the wallet menu's interface is designed
const hideAmounts = computed({
  get: () => preferences.value.hideAmounts,
  set: (value) => setPreferences({ hideAmounts: value }),
})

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

// the global wallet middleware turns away a route whose walletId isn't a UUID, so every wallet page is shown one
const walletId = computed(() => route.params.walletId as string)
const basePath = computed(() => `/wallets/${walletId.value}`)

// no page lists the wallets stream, and without it the layout could never tell a wallet that doesn't exist from one that hasn't arrived yet
$sync.setDemand('wallet', ['wallets'])
onScopeDispose(() => $sync.setDemand('wallet', []))

// every wallet rather than the one the route names, so the query takes no parameter that could be gone while the layout is being torn down
const wallets = liveIncrementalQuery(
  db.select().from(schema.wallets).where(not(schema.wallets.deleted)),
  schema.wallets.id,
)
const loading = useFirstSync(['wallets'], wallets)

/**
 * The wallet the route names, undefined while its row hasn't arrived and when it doesn't exist
 *
 * A wallet we hold no key for has no row at all, so it reads as one that doesn't exist and the user is sent back to their list of wallets
 */
const wallet = computed(() =>
  (wallets.rows.value ?? []).find((row) => row.id === walletId.value),
)

// a deleted wallet counts as one that doesn't exist, the same way the overview leaves it out of its list
watchEffect(() => {
  if (!loading.value && !wallet.value) {
    void notFound()
  }
})

const routeName = computed(() => route.name?.toString())

/**
 * Where the current page's back button leads, undefined on a page that is shown with the navigation menu instead
 */
const backTo = computed(() => route.meta.backTo?.(route))

useHead({
  // the parts are template params rather than reads inside the template, since unhead only tracks the refs it finds in the head input: a name arriving with the wallet's row would otherwise never reach the title
  templateParams: {
    // the page name follows the common pattern "pages.pageName.pageName", and the overview goes without one
    page: computed(() =>
      routeName.value === 'wallets-walletId'
        ? ''
        : t(`pages.${routeName.value}.${routeName.value}`),
    ),
    wallet: computed(() => wallet.value?.name ?? ''),
    // not called "site", which Nuxt SEO owns and fills with the whole site config object
    appName: computed(() => t('nuxtSiteConfig.name')),
  },
  // unhead drops an empty part along with the separator beside it, so a wallet whose name we don't know yet leaves no gap
  titleTemplate: (titleChunk) =>
    titleChunk ? '%page %separator %wallet %separator %appName' : '%appName',
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})

const open = ref(true)
// a media query can't read a `var()`, so we resolve the `lg` breakpoint from the root element, where `main.css` exposes it
const lg = useMediaQuery(
  () =>
    `(min-width: ${getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-lg')})`,
)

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
      `pages.wallets-walletId${x.rel ? '-' + x.rel : ''}.wallets-walletId${x.rel ? '-' + x.rel : ''}`,
    ),
    icon: x.icon,
  })),
)
</script>
<template>
  <div class="flex">
    <USidebar
      v-if="!backTo"
      v-model:open="open"
      mode="drawer"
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
            @click="open = lg ? open : false"
          >
            {{ item.label }}
          </UButton>
        </li>
      </ul>

      <!-- TODO: placeholder, to be designed with the rest of the wallet menu -->
      <UCheckbox
        v-model="hideAmounts"
        class="mt-4 px-6"
        :label="$t('general.hideAmounts')"
      />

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
    <main class="relative flex min-h-screen w-full grow flex-col">
      <header
        class="fixed top-0 left-0 z-20 flex w-full items-center justify-between gap-6 p-6"
      >
        <IconButton
          v-if="backTo"
          :label="$t('general.back')"
          :to="backTo"
          icon="material-symbols:arrow-back-rounded"
          square
          color="neutral"
          variant="soft"
        />
        <IconButton
          v-else
          :label="$t('general.toggleSidebar')"
          icon="material-symbols:menu-rounded"
          square
          color="neutral"
          variant="soft"
          @click="open = !open"
        />

        <IconButton
          :label="$t('pages.index.index')"
          icon="material-symbols:home-outline-rounded"
          square
          color="neutral"
          variant="soft"
          href="/"
        />
      </header>
      <div class="m-6 flex h-9 items-center justify-center">
        <USkeleton v-if="!wallet" class="h-6 w-48" />
        <h1 v-else class="text-center">{{ wallet.name }}</h1>
      </div>
      <slot />
      <details v-if="showDevTools">
        <summary @click="toggleRepl">Open REPL</summary>
        <pglite-repl v-if="openRepl" class="flex h-96" :pg="pg" />
      </details>
    </main>
  </div>
  <UnlockModal />
  <LogoutModal />
</template>
