import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import type { AppEnv, NativeBuild } from './appEnv'
import { baseUrls, type DeployedEnv } from './app/lib/origins'
import en from './i18n/locales/en'

const appName = en.nuxtSiteConfig.name

/**
 * `NATIVE=oss`, `play` or `ios` builds the files that app bundles, see `capacitor.config.ts`. False for the web app
 */
const native =
  (['oss', 'play', 'ios'] as const).find(
    (build): build is NativeBuild => build === process.env.NATIVE,
  ) ?? false

/**
 * Config overrides of a deployed environment, selected with `nuxt generate --envName <appEnv>`
 *
 * `local` uses the base config. The SEO modules then work out the site URL from the server
 */
const envConfig = (appEnv: DeployedEnv) => ({
  vite: { define: { 'import.meta.appEnv': JSON.stringify(appEnv) } },
  site: { url: baseUrls[appEnv], indexable: appEnv === 'prod' },
  i18n: { baseUrl: baseUrls[appEnv] },
  // link previews only load an image from an absolute URL
  app: {
    head: {
      meta: [
        { property: 'og:image', content: `${baseUrls[appEnv]}/og-card.png` },
      ],
    },
  },
})

/**
 * Pages listed in the sitemap for search engines. They need no data, so we prerender them at build time for search engines and browsers without JavaScript
 */
const indexedPages = ['/', '/login', '/signup']

// the single canonical version for the whole app lives in the repo root's package.json
const appVersion = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../package.json', import.meta.url)),
    'utf8',
  ),
).version as string

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // scripts/build-web.sh sets the commit, so that two builds of a commit give the same files. Nuxt picks a random id otherwise
  buildId: process.env.BUILD_ID,

  $env: {
    dev: envConfig('dev'),
    prod: envConfig('prod'),
  },

  modules: ['@nuxt/ui', '@nuxtjs/i18n', '@nuxtjs/seo', '@vueuse/nuxt'],
  // @nuxt/fonts would download the fonts from Google. main.css imports them from npm packages instead
  ui: { fonts: false },
  // the native apps serve their own files. nothing is prerendered, so index.html is the app itself
  ssr: !native,
  routeRules: native
    ? undefined
    : {
        // pages need PGlite, which only runs in the browser, so they render there from 200.html. search engines don't list them
        '/**': { ssr: false, robots: false },
        ...Object.fromEntries(
          indexedPages.map((page) => [
            page,
            {
              ssr: true,
              prerender: true,
              robots: true,
              // nuxt-robots turns the `robots: false` of `/**` into a noindex header. these pages would inherit it, and the sitemap leaves out any page with that header
              headers: { 'X-Robots-Tag': 'index, follow' },
            },
          ]),
        ),
      },
  // we prerender only the pages listed above, not the pages they link to
  nitro: { prerender: { crawlLinks: false } },
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // the Content-Security-Policy blocks inline scripts, and an import map can only be inline. `modules/externalScripts.ts` moves the other inline scripts into files
  // the prerendered pages load no data, so they need no payload files
  // `useServiceWorker` offers new versions. Nuxt's hourly check would reload the app on the next page change, and would make WEBCAT's extension reload the tab at once (docs/living/webcat.md)
  experimental: {
    entryImportMap: false,
    payloadExtraction: false,
    checkOutdatedBuildInterval: false,
  },

  runtimeConfig: {
    public: {
      appVersion,
      // who takes the payments. Shown for bank and cash deposits, and on a payment confirmation. Set at build time with the NUXT_PUBLIC_DEPOSIT_* variables, to keep it out of the repo
      deposit: {
        iban: '',
        holder: '',
        street: '',
        number: '',
        postcode: '',
        city: '',
        country: '',
        email: '',
      },
    },
  },

  // make `<pglite-repl>` work for development
  vue: {
    compilerOptions: {
      isCustomElement: (tag: string) => tag.startsWith('pglite-'),
    },
  },

  vite: {
    define: {
      'import.meta.appEnv': JSON.stringify('local' satisfies AppEnv),
      'import.meta.native': JSON.stringify(native),
    },
    plugins: [tailwindcss()],
    resolve: {
      alias: [
        {
          find: /^zod$/,
          replacement: fileURLToPath(
            new URL('./app/lib/zod.ts', import.meta.url),
          ),
        },
      ],
    },
    optimizeDeps: {
      include: [
        '@noble/ciphers/aes.js',
        '@noble/ciphers/chacha.js',
        '@noble/ciphers/utils.js',
        '@noble/curves/ed448.js',
        '@noble/curves/nist.js',
        '@noble/hashes/argon2.js',
        '@noble/hashes/hkdf.js',
        '@noble/hashes/scrypt.js',
        '@noble/hashes/sha3.js',
        '@noble/hashes/utils.js',
        '@noble/post-quantum/hybrid.js',
        '@noble/post-quantum/ml-dsa.js',
        '@noble/post-quantum/ml-kem.js',
        '@electric-sql/pglite',
        '@electric-sql/pglite/live',
        '@electric-sql/pglite/worker',
        '@electric-sql/pglite-repl/webcomponent',
        'buffer',
        'drizzle-orm',
        'drizzle-orm/pg-core',
        'drizzle-orm/pg-core/dialect',
        'drizzle-orm/pglite',
        'zod/v4',
        '@iconify/vue',
        '@noble/hashes/hmac.js',
        'colorjs.io',
        'luxon',
        'rrule-temporal',
        '@noble/hashes/sha2.js',
        '@tanstack/vue-virtual',
      ],
      exclude: ['@electric-sql/pglite'],
    },
    // the timing report only lists plugins we expect to be slow: i18n, the Vue compiler and the PGlite worker
    build: {
      rolldownOptions: { checks: { pluginTimings: false } },
      // Vite embeds small files as `data:` URLs, and the Content-Security-Policy blocks embedded fonts
      assetsInlineLimit: 0,
    },
    worker: { rolldownOptions: { checks: { pluginTimings: false } } },
  },

  hooks: {
    // the Content-Security-Policy blocks prefetching, and the service worker downloads every file anyway
    'build:manifest'(manifest) {
      for (const entry of Object.values(manifest)) {
        entry.prefetch = false
      }
    },
  },

  ogImage: {
    enabled: false,
  },
  sitemap: {
    enabled: true,
    zeroRuntime: true,
    // the other routes are client-side pages. search engines don't list them
    excludeAppSources: true,
    urls: indexedPages,
    // the comment they add holds the time of the build
    credits: false,
  },
  robots: {
    enabled: true,
  },
  seo: {
    // seo utils
    enabled: true,
    // deprecated
    automaticTwitterTags: false,
  },
  schemaOrg: {
    enabled: false,
  },
  linkChecker: {
    enabled: false,
  },

  // the server redirects `/login` to `/login/`, the folder holding the prerendered page. canonical links and the sitemap use the URL that answers directly
  site: { name: appName, trailingSlash: true },

  icon: {
    provider: 'none',
    clientBundle: {
      icons: [
        // nuxt ui icons
        // 'material-symbols:arrow-downward-rounded',
        'material-symbols:arrow-back-rounded',
        'material-symbols:arrow-forward-rounded',
        // 'material-symbols:arrow-upward-rounded',
        'material-symbols:error-outline-rounded',
        'material-symbols:check-rounded',
        // 'material-symbols:keyboard-double-arrow-left-rounded',
        // 'material-symbols:keyboard-double-arrow-right-rounded',
        'material-symbols:keyboard-arrow-down-rounded',
        'material-symbols:chevron-left-rounded',
        'material-symbols:chevron-right-rounded',
        // 'material-symbols:keyboard-arrow-up-rounded',
        'material-symbols:close-rounded',
        'material-symbols:content-copy-outline-rounded',
        // 'material-symbols:inventory-rounded',
        'material-symbols:dark-mode-outline-rounded',
        // 'material-symbols:drag-indicator',
        'material-symbols:more-horiz',
        // 'material-symbols:cancel-outline-rounded',
        'material-symbols:arrow-outward-rounded',
        // 'material-symbols:visibility-outline-rounded',
        // 'material-symbols:visibility-off-outline-rounded',
        'material-symbols:description-outline-rounded',
        // 'material-symbols:folder-outline-rounded',
        'material-symbols:folder-open-outline-rounded',
        'material-symbols:tag-rounded',
        'material-symbols:info-outline-rounded',
        'material-symbols:light-mode-outline-rounded',
        'material-symbols:progress-activity',
        'material-symbols:print-outline-rounded',
        'material-symbols:menu-rounded',
        'material-symbols:remove-rounded',
        // 'material-symbols:left-panel-close-outline-rounded',
        // 'material-symbols:left-panel-open-outline-rounded',
        'material-symbols:add-rounded',
        // 'material-symbols:refresh-rounded',
        'material-symbols:search-rounded',
        // 'material-symbols:stop-outline-rounded',
        // 'material-symbols:star-outline-rounded',
        'material-symbols:check-circle-outline-rounded',
        // 'material-symbols:desktop-windows-outline-rounded',
        'material-symbols:lightbulb-outline-rounded',
        'material-symbols:upload-rounded',
        'material-symbols:warning-outline-rounded',
        // naito Wallet UI icons
        'material-symbols:logout-rounded',
        'material-symbols:accessibility-new-rounded',
        'material-symbols:language',
        'material-symbols:account-balance-wallet-outline',
        'material-symbols:cached-rounded',
        'material-symbols:open-in-new-rounded',
        'material-symbols:share-outline',
        'material-symbols:edit-outline-rounded',
        'material-symbols:delete-outline-rounded',
        'material-symbols:lock-outline',
        'material-symbols:colorize-outline-rounded',
        'material-symbols:lock-reset-rounded',
        'material-symbols:encrypted-outline-rounded',
        'material-symbols:sim-card-outline-rounded',
        'material-symbols:ar-stickers-outline',
        'material-symbols:qr-code-rounded',
        'material-symbols:arming-countdown-outline-rounded',
        'material-symbols:gpp-maybe-outline-rounded',
        'material-symbols:database-off-outline-rounded',
        'material-symbols:how-to-reg-outline-rounded',
        'material-symbols:download-rounded',
        'material-symbols:cloud-off-outline-rounded',
        'material-symbols:team-dashboard-outline',
        'material-symbols:account-balance-outline-rounded',
        'material-symbols:schedule-outline-rounded',
        'material-symbols:receipt-long-outline-rounded',
        'material-symbols:analytics-outline-rounded',
        'material-symbols:date-range-outline-rounded',
        'material-symbols:calendar-today-outline-rounded',
        'material-symbols:handshake-outline-rounded',
        'material-symbols:drafts-outline-rounded',
        'material-symbols:category-outline-rounded',
        'material-symbols:celebration-outline-rounded',
        'material-symbols:label-outline-rounded',
        'material-symbols:home-outline-rounded',
        'material-symbols:question-mark-rounded',
        'material-symbols:folder-zip-outline-rounded',
        'material-symbols:functions-rounded',
        'material-symbols:person-outline-rounded',
        'material-symbols:storefront-outline-rounded',
        'material-symbols:expand-more-rounded',
        'material-symbols:trending-up-rounded',
        'material-symbols:trending-down-rounded',
        'material-symbols:image-outline-rounded',
        'material-symbols:no-photography-outline-rounded',
        'material-symbols:photo-camera-outline-rounded',
        'material-symbols:undo-rounded',
        'material-symbols:filter-alt-off-outline-rounded',
        'material-symbols:filter-list-off-rounded',
        'material-symbols:sort-by-alpha-rounded',
        'material-symbols:cloud-done-outline-rounded',
        'material-symbols:cloud-download-outline-rounded',
        'material-symbols:domino-mask-outline',
        'material-symbols:sync-alt-rounded',
        'material-symbols:database-outline',
        'material-symbols:mail-outline-rounded',
        'material-symbols:stacked-email-outline-rounded',
        'material-symbols:money-bag-outline-rounded',
        'material-symbols:rocket-launch-outline-rounded',
        'material-symbols:currency-exchange-rounded',
        'material-symbols:forum-outline-rounded',
        'material-symbols:table-outline',
        'material-symbols:account-circle-outline',
        'material-symbols:report-outline-rounded',
        'material-symbols:table-eye-outline-rounded',
        'material-symbols:contract-edit-outline-rounded',
        'material-symbols:autoplay-rounded',
        'material-symbols:volunteer-activism-outline-rounded',
        'material-symbols:group-add-outline-rounded',
        'material-symbols:call-split-rounded',
        'material-symbols:drive-file-move-outline-rounded',
        'material-symbols:event-upcoming-outline-rounded',
        'material-symbols:contactless-outline-rounded',
        'material-symbols:webhook-rounded',
        'material-symbols:redo-rounded',
        'material-symbols:block-outline',
        'material-symbols:feedback-outline-rounded',
        'material-symbols:timeline',
        'material-symbols:grouped-bar-chart-rounded',
        'material-symbols:monitoring-rounded',
        'material-symbols:donut-large-rounded',
        'material-symbols:table-chart-outline',
        // dev only
        'material-symbols:data-object-rounded',
      ],
    },
  },

  app: {
    head: {
      viewport:
        'width=device-width, initial-scale=1, interactive-widget=resizes-content, viewport-fit=cover',
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        // the SVG switches its colour with the browser's theme. a `media` attribute on this link would follow the app's theme instead, because the app sets the page's color-scheme
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: '/apple-touch-icon.png',
        },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      noscript: [
        {
          innerHTML: '<style>html .noscript-only{display:revert-layer}</style>',
        },
      ],
      // a link preview of a page that isn't prerendered, such as a wallet, reads these from 200.html
      meta: [
        { name: 'apple-mobile-web-app-title', content: appName },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'description', content: en.nuxtSiteConfig.description },
        {
          name: 'keywords',
          content:
            'money tracking, expense tracker, budget, personal finance, shared expenses, debts, end-to-end encrypted, local-first, privacy, offline, self-hosted',
        },
        { property: 'og:title', content: appName },
        { property: 'og:description', content: en.nuxtSiteConfig.description },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: appName },
      ],
    },
  },

  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'en',
    // `reviewed` means a native speaker proofread the locale. We warn the user when the app shows any other locale
    locales: [
      {
        code: 'en',
        language: 'en-US',
        file: 'en.ts',
        name: 'English',
        reviewed: true,
      },
      {
        code: 'de',
        language: 'de-CH',
        file: 'de.ts',
        name: 'Deutsch',
      },
      {
        code: 'fr',
        language: 'fr-CH',
        file: 'fr.ts',
        name: 'Français',
        reviewed: true,
      },
      {
        code: 'es',
        language: 'es-ES',
        file: 'es.ts',
        name: 'Español',
      },
      {
        code: 'zh',
        language: 'zh-CN',
        file: 'zh.ts',
        name: '简体中文',
      },
      {
        code: 'hi',
        language: 'hi-IN',
        file: 'hi.ts',
        name: 'हिन्दी',
      },
      {
        code: 'ru',
        language: 'ru-RU',
        file: 'ru.ts',
        name: 'Русский',
      },
      {
        code: 'ja',
        language: 'ja-JP',
        file: 'ja.ts',
        name: '日本語',
      },
      {
        code: 'ar',
        language: 'ar-SA',
        dir: 'rtl',
        file: 'ar.ts',
        name: 'العربية',
      },
    ],
  },
})
