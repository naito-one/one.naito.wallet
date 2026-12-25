<script setup lang="ts">
import { incomingFile } from '~/lib/incomingFile'
import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery, pg } from '~/db/database'
import * as schema from '~/db/schema'
import { createReusableTemplate } from '@vueuse/core'
import { routeWalletKey } from '~/composables/useMainCurrency'
import { flaggedWallets } from '~/sync/store'
import { triggeredTips } from '~/lib/tips'

// `<DevOnly>` only renders under the dev server, so a deployed dev build checks its environment instead
const showDevTools = useIsDev()

const runtimeConfig = useRuntimeConfig()
// shown after the version: the app build, and the environment
const buildInfo = [import.meta.native || 'web', import.meta.appEnv]
  .filter(Boolean)
  .join(' ')
const { t, localeProperties } = useI18n()
const route = useRoute()
const router = useRouter()

const notFound = useWalletNotFound()

const openRepl = ref(false)

const alertSubscriptionIgnoredPages = [
  'wallets-walletId-planned-plannedId',
  'wallets-walletId-debts-debtId',
]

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

// the global wallet middleware already checked that walletId is a UUID
const walletId = computed(() => route.params.walletId as string)
const basePath = computed(() => `/wallets/${walletId.value}`)

// we query every wallet, so the query has no parameter. the route's walletId can be gone while the layout is torn down
const wallets = liveIncrementalQuery(
  db.select().from(schema.wallets).where(not(schema.wallets.deleted)),
  schema.wallets.id,
)
const loading = useFirstSync(['wallets'], wallets)

/**
 * The wallet of the route's walletId. Undefined until its row arrives, and when it doesn't exist
 *
 * We store no row for a wallet we hold no key for, so the user is sent back to their wallets
 */
const wallet = computed(() =>
  (wallets.rows.value ?? []).find((row) => row.id === walletId.value),
)
provide(routeWalletKey, wallet)

const { $rotation } = useNuxtApp()
const toast = useToast()
const localePath = useLocalePath()
const rotationFlags = liveIncrementalQuery(
  flaggedWallets(db),
  schema.walletRotations.walletId,
)
// send the user away while this session or another one rotates the wallet
watch(
  () =>
    $rotation.status.rotating.includes(walletId.value) ||
    (rotationFlags.rows.value ?? []).some(
      (row) => row.walletId === walletId.value,
    ),
  (rotating) => {
    if (rotating) {
      toast.add({
        title: t('general.walletRotating.title'),
        description: t('general.walletRotating.description'),
        color: 'warning',
        icon: 'material-symbols:arming-countdown-outline-rounded',
      })
      void navigateTo(localePath('/'), { replace: true })
    }
  },
  { immediate: true },
)

// true while the user deletes a demo wallet on the way out, which then counts as missing
const deletingDemo = ref(false)
const { demos } = useDemoWallets()
const demo = computed(() =>
  demos.value?.some((one) => one.walletId === walletId.value),
)

// a deleted wallet counts as missing, like on the overview
useLeaveWhenMissing(
  () => !loading.value && !wallet.value && !deletingDemo.value,
  notFound,
)

const routeName = computed(() => route.name?.toString())

/**
 * Where the current page's back button leads. Undefined on pages showing the navigation menu
 */
const backTo = computed(() => {
  const target = route.meta.backTo?.(route)
  // if the user came from the target page, we keep its query, such as the chosen tab
  const previous = router.options.history.state.back
  return typeof previous === 'string' && previous.split('?')[0] === target
    ? previous
    : target
})

useHead({
  // unhead only tracks refs in the head input, so the parts are template params. otherwise the wallet's name would never reach the title
  templateParams: {
    // the translated page name, at key "pages.<page>.<page>". the overview has none
    page: computed(() =>
      routeName.value === 'wallets-walletId'
        ? ''
        : t(`pages.${routeName.value}.${routeName.value}`),
    ),
    wallet: computed(() => wallet.value?.name ?? ''),
    // not called "site", which Nuxt SEO owns and fills with the whole site config object
    appName: computed(() => t('nuxtSiteConfig.name')),
  },
  // unhead drops an empty part and its separator, so an unknown wallet name leaves no gap
  titleTemplate: (titleChunk) =>
    titleChunk ? '%page %separator %wallet %separator %appName' : '%appName',
  htmlAttrs: {
    dir: () => localeProperties.value.dir || 'ltr',
  },
})

// set on the sidebar too, since its own root sets a default that would hide the inherited one
const sidebarWidth = { '--sidebar-width': '18rem' }
const lg = useBreakpoint('lg')
/**
 * True if the sidebar is shown. Starts open on a large screen, where it is part of the page, and closed on a phone, where it covers the page
 */
const open = ref(lg.value)
watch(lg, (value) => {
  open.value = value
})
const [DefineMenu, ReuseMenu] = createReusableTemplate()

// the record form triggers it when it saves a new planned payment. The link is hidden while the menu is closed, so we point at the button opening it
useTip(
  'planned-saved',
  () => [
    {
      target: open.value ? 'nav-planned' : 'menu',
      title: t('general.plannedTip.title'),
      body: t('general.plannedTip.body'),
    },
  ],
  () => triggeredTips.has('planned-saved'),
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
    rel: 'budgets',
    icon: 'material-symbols:drafts-outline-rounded',
  },
  {
    rel: 'planned',
    icon: 'material-symbols:date-range-outline-rounded',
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
  {
    rel: 'import',
    icon: 'material-symbols:database-outline',
  },
])

const items = computed(() =>
  base.value.map((x) => ({
    href: `${basePath.value}/${x.rel}`,
    tip: x.rel === 'planned' ? 'nav-planned' : undefined,
    label: t(
      `pages.wallets-walletId${x.rel ? '-' + x.rel : ''}.wallets-walletId${x.rel ? '-' + x.rel : ''}`,
    ),
    icon: x.icon,
  })),
)
</script>
<template>
  <div class="flex" :style="sidebarWidth">
    <DefineMenu>
      <ul>
        <li v-for="item in items">
          <UButton
            :icon="item.icon"
            :to="item.href"
            :data-tip="item.tip"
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

      <SettingsPreferences class="px-6" />
      <SettingsAccessibilityHorizontal class="px-6" />

      <div class="mt-auto mb-6 flex items-center justify-center pt-6">
        <p>{{ $t('nuxtSiteConfig.name') }}</p>
        <p class="ms-2 font-mono text-xs">
          v{{ runtimeConfig.public.appVersion }} {{ buildInfo }}
        </p>
      </div>
    </DefineMenu>
    <template v-if="!backTo">
      <USidebar
        v-if="lg"
        v-model:open="open"
        class="z-100"
        :style="sidebarWidth"
      >
        <ReuseMenu />
      </USidebar>
      <BottomSheet
        v-else
        v-model:open="open"
        class="inset-0 z-100"
        :handle-label="$t('general.toggleSidebar')"
      >
        <ReuseMenu />
      </BottomSheet>
    </template>
    <!-- on a phone, the open menu covers the page. The page then takes no input and shows no tip -->
    <main
      :inert="open && !lg && !backTo"
      class="relative flex min-h-screen w-full grow flex-col pt-(--safe-top) pb-(--safe-bottom)"
    >
      <header
        class="pointer-events-none fixed top-(--safe-top) left-0 z-20 flex w-full items-center justify-between gap-6 p-6 *:pointer-events-auto"
      >
        <IconButton
          v-if="backTo"
          :label="$t('general.back')"
          :to="backTo"
          icon="material-symbols:arrow-back-rounded"
          :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
          square
          color="neutral"
          variant="soft"
        />
        <!-- the open sidebar covers this button on desktop, so it widens to push the next button past the sidebar's edge -->
        <div
          v-else
          class="w-8 transition-[width] duration-200 ease-out motion-reduce:transition-none"
          :class="{ 'lg:w-[calc(var(--sidebar-width)-1.5rem)]': open }"
        >
          <!-- no tooltip, unlike other icon-only buttons: on a phone, closing the drawer focused the button and opened its tooltip, which took the next tap -->
          <UButton
            :aria-label="$t('general.toggleSidebar')"
            icon="material-symbols:menu-rounded"
            data-tip="menu"
            square
            color="neutral"
            variant="outline"
            @click="open = !open"
          />
        </div>
        <NavFeedback />

        <BusyIndicator class="ms-auto" />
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
        <h1 v-else :class="`text-center ${demo ? 'italic' : ''}`">
          {{ wallet.name }}
        </h1>
      </div>
      <slot />
      <details v-if="showDevTools">
        <summary @click="toggleRepl">Open REPL</summary>
        <pglite-repl v-if="openRepl" class="flex h-96" :pg="pg" />
      </details>
      <div
        v-if="routeName && !alertSubscriptionIgnoredPages.includes(routeName)"
        class="pointer-events-none sticky bottom-[calc(5.5rem+var(--safe-bottom))] z-10 mb-18 flex w-full md:justify-center"
      >
        <AlertSubscription
          class="pointer-events-auto mx-6 w-[calc(100%-8.75rem)] md:w-xl"
        />
      </div>
    </main>
  </div>
  <UnlockModal />
  <ImportChooserModal v-if="incomingFile" />
  <LogoutModal />
  <WalletLeaveDemoModal v-model:deleting="deletingDemo" :wallet-id="walletId" />
</template>
