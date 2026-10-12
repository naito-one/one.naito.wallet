import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import type { AppEnv } from './appEnv'

const appName = 'Naito Wallet'

type DeployedEnv = Exclude<AppEnv, 'local'>

const baseUrls: Record<DeployedEnv, string> = {
  dev: 'https://dev.wallet.naito.one',
  prod: 'https://wallet.naito.one',
}

/**
 * What a deployed environment overrides in the config below, selected with `nuxt generate --envName <appEnv>`
 *
 * `local` has no entry: it is what the config itself holds, so the dev server and a build made without `--envName` both get it, and the site URL is left for the SEO modules to work out from the server they run on.
 */
const envConfig = (appEnv: DeployedEnv) => ({
  vite: { define: { 'import.meta.appEnv': JSON.stringify(appEnv) } },
  site: { url: baseUrls[appEnv] },
  i18n: { baseUrl: baseUrls[appEnv] },
})

// the single canonical version for the whole app lives in the repo root's package.json
const appVersion = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../package.json', import.meta.url)),
    'utf8',
  ),
).version as string

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  $env: {
    dev: envConfig('dev'),
    prod: envConfig('prod'),
  },

  modules: ['@nuxt/ui', '@nuxtjs/i18n', '@nuxtjs/seo', '@vueuse/nuxt'],
  // PGlite lives in the browser, so nothing can render on the server
  ssr: false,
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  runtimeConfig: {
    public: {
      appVersion,
    },
  },

  // make `<pglite-repl>` work for development
  vue: {
    compilerOptions: {
      isCustomElement: (tag: string) => tag.startsWith('pglite-'),
    },
  },

  vite: {
    define: { 'import.meta.appEnv': JSON.stringify('local' satisfies AppEnv) },
    plugins: [tailwindcss()],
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
        '@noble/hashes/sha2.js',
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
        'zod',
      ],
      exclude: ['@electric-sql/pglite'],
    },
  },

  hooks: {
    // PGlite's WebAssembly and its data file are resolved by URL at runtime in the worker, and the QR decoder's WebAssembly is fetched on the first scan, so the document prefetching them only spends the first seconds of every page load on 16 MB the renderer never looks at, at the lowest priority there is, which the request that actually needs them then waits behind
    'build:manifest'(manifest) {
      for (const entry of Object.values(manifest)) {
        entry.assets = entry.assets?.filter(
          (asset) => !/\.(?:wasm|data)$/.test(asset),
        )
      }
    },
  },

  ogImage: {
    enabled: false,
  },
  sitemap: {
    enabled: true,
  },
  robots: {
    enabled: true,
  },
  seo: {
    // seo utils
    enabled: true,
    // it's deprecated apparently
    automaticTwitterTags: false,
  },
  schemaOrg: {
    enabled: false,
  },
  linkChecker: {
    enabled: false,
  },

  site: { name: appName },

  icon: {
    provider: 'none',
    clientBundle: {
      icons: [
        // nuxt ui icons
        // TODO: purge unused
        'material-symbols:arrow-downward-rounded',
        'material-symbols:arrow-back-rounded',
        'material-symbols:arrow-forward-rounded',
        'material-symbols:arrow-upward-rounded',
        'material-symbols:error-outline-rounded',
        'material-symbols:check-rounded',
        'material-symbols:keyboard-double-arrow-left-rounded',
        'material-symbols:keyboard-double-arrow-right-rounded',
        'material-symbols:keyboard-arrow-down-rounded',
        'material-symbols:chevron-left-rounded',
        'material-symbols:chevron-right-rounded',
        'material-symbols:keyboard-arrow-up-rounded',
        'material-symbols:close-rounded',
        'material-symbols:content-copy-outline-rounded',
        'material-symbols:inventory-rounded',
        'material-symbols:dark-mode-outline-rounded',
        'material-symbols:drag-indicator',
        'material-symbols:more-horiz',
        'material-symbols:cancel-outline-rounded',
        'material-symbols:arrow-outward-rounded',
        'material-symbols:visibility-outline-rounded',
        'material-symbols:visibility-off-outline-rounded',
        'material-symbols:description-outline-rounded',
        'material-symbols:folder-outline-rounded',
        'material-symbols:folder-open-outline-rounded',
        'material-symbols:tag-rounded',
        'material-symbols:info-outline-rounded',
        'material-symbols:light-mode-outline-rounded',
        'material-symbols:progress-activity',
        'material-symbols:menu-rounded',
        'material-symbols:remove-rounded',
        'material-symbols:left-panel-close-outline-rounded',
        'material-symbols:left-panel-open-outline-rounded',
        'material-symbols:add-rounded',
        'material-symbols:refresh-rounded',
        'material-symbols:search-rounded',
        'material-symbols:stop-outline-rounded',
        'material-symbols:star-outline-rounded',
        'material-symbols:check-circle-outline-rounded',
        'material-symbols:desktop-windows-outline-rounded',
        'material-symbols:lightbulb-outline-rounded',
        'material-symbols:upload-rounded',
        'material-symbols:warning-outline-rounded',
        // naito wallet ui icons
        'material-symbols:login-rounded',
        'material-symbols:logout-rounded',
        'material-symbols:accessibility-new-rounded',
        'material-symbols:language',
        'material-symbols:account-balance-wallet-outline',
        'material-symbols:cached-rounded',
        'material-symbols:open-in-new-rounded',
        'material-symbols:share-outline',
        'material-symbols:edit-outline-rounded',
        'material-symbols:delete-outline-rounded',
        'material-symbols:lock-reset-rounded',
        'material-symbols:encrypted-outline-rounded',
        'material-symbols:sim-card-outline-rounded',
        'material-symbols:ar-stickers-outline',
        'material-symbols:new-window-rounded',
        'material-symbols:qr-code-rounded',
        'material-symbols:arming-countdown-outline-rounded',
        'material-symbols:gpp-maybe-outline-rounded',
        'material-symbols:database-off-outline-rounded',
        'material-symbols:how-to-reg-outline-rounded',
        'material-symbols:download-rounded',
        'tabler:cloud-down',
        'material-symbols:cloud-off-outline-rounded',
        'material-symbols:team-dashboard-outline',
        'material-symbols:account-balance-outline-rounded',
        'material-symbols:receipt-long-outline-rounded',
        'material-symbols:analytics-outline-rounded',
        'material-symbols:inbox-outline-rounded',
        'material-symbols:handshake-outline-rounded',
        'material-symbols:category-outline-rounded',
        'material-symbols:label-outline-rounded',
        'material-symbols:home-outline-rounded',
        'material-symbols:question-mark-rounded',
        'material-symbols:folder-zip-outline-rounded',
        'material-symbols:person-outline-rounded',
        'material-symbols:expand-more-rounded',
        'material-symbols:trending-up-rounded',
        'material-symbols:trending-down-rounded',
        'material-symbols:trending-flat-rounded',
        'material-symbols:image-outline-rounded',
        'material-symbols:no-photography-outline-rounded',
        'material-symbols:photo-camera-outline-rounded',
        // dev UI icons
        'material-symbols:data-object-rounded',
        // category icons
        // TODO: ideally don't bundle them, and allow direct API fetch for any iconify icon for custom categories (choose 2-3 icon families)
        'material-symbols:apartment-rounded',
        'material-symbols:apparel-outline',
        'material-symbols:apps',
        'material-symbols:bolt-outline-rounded',
        'material-symbols:book-2-outline-rounded',
        'material-symbols:boy-rounded',
        'material-symbols:build-outline-rounded',
        'material-symbols:cake-outline-rounded',
        'material-symbols:call-outline-rounded',
        'material-symbols:car-rental-outline-rounded',
        'material-symbols:casino-outline',
        'material-symbols:checkbook-outline-rounded',
        'material-symbols:construction-rounded',
        'material-symbols:contract-outline-rounded',
        'material-symbols:cottage-outline-rounded',
        'material-symbols:credit-card-outline',
        'material-symbols:currency-exchange-rounded',
        'material-symbols:deployed-code-update-outline-rounded',
        'material-symbols:devices-other-outline-rounded',
        'material-symbols:directions-bus-outline-rounded',
        'material-symbols:directions-car-outline-rounded',
        'material-symbols:ev-station-outline-rounded',
        'material-symbols:favorite-outline-rounded',
        'material-symbols:featured-seasonal-and-gifts',
        'material-symbols:finance-chip-outline',
        'material-symbols:finance-mode-rounded',
        'material-symbols:fitness-center-rounded',
        'material-symbols:garage-outline-rounded',
        'material-symbols:gavel-rounded',
        'material-symbols:grocery',
        'material-symbols:health-and-beauty-outline-rounded',
        'material-symbols:health-and-safety-outline-rounded',
        'material-symbols:home-and-garden-outline-rounded',
        'material-symbols:key-outline-rounded',
        'material-symbols:local-parking-rounded',
        'material-symbols:local-taxi-outline-rounded',
        'material-symbols:lunch-dining-outline-rounded',
        'material-symbols:mail-outline-rounded',
        'material-symbols:money-outline-rounded',
        'material-symbols:mop-outline',
        'material-symbols:other-admission-outline-rounded',
        'material-symbols:package-2-outline',
        'material-symbols:partner-exchange-outline-rounded',
        'material-symbols:payments-outline-rounded',
        'material-symbols:pets',
        'material-symbols:real-estate-agent-outline-rounded',
        'material-symbols:request-quote-outline-rounded',
        'material-symbols:restaurant-rounded',
        'material-symbols:savings-outline-rounded',
        'material-symbols:school-outline-rounded',
        'material-symbols:send-money-rounded',
        'material-symbols:settings-outline-rounded',
        'material-symbols:shield-with-house-outline-rounded',
        'material-symbols:shopping-bag-outline',
        'material-symbols:sign-language-outline-rounded',
        'material-symbols:square-foot',
        'material-symbols:sync-alt-rounded',
        'material-symbols:toll-outline-rounded',
        'material-symbols:train-outline-rounded',
        'material-symbols:travel-rounded',
        'material-symbols:tune-rounded',
        'material-symbols:tv-gen-outline-rounded',
        'material-symbols:undo-rounded',
        'material-symbols:unknown-document-outline-rounded',
        'material-symbols:verified-outline-rounded',
        'material-symbols:wifi-rounded',
        'material-symbols:wifi-home-outline-rounded',
        'material-symbols:wine-bar-outline-rounded',
        'material-symbols:work-outline',
        'material-symbols:your-trips-outline-rounded',
      ],
    },
  },

  app: {
    head: {
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: '/favicon-96x96.png',
          sizes: '96x96',
        },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'shortcut icon', href: '/favicon.ico' },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: '/apple-touch-icon.png',
        },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      meta: [{ name: 'apple-mobile-web-app-title', content: appName }],
    },
  },

  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'en',
    locales: [
      {
        code: 'en',
        language: 'en-US',
        file: 'en.ts',
        name: 'English',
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
