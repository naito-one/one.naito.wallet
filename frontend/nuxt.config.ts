import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

const appName = 'Naito Wallet'
// TODO: from env
const baseUrl = 'https://dev.wallet.naito.one'

// the single canonical version for the whole app lives in the repo root's package.json
const appVersion = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../package.json', import.meta.url)),
    'utf8',
  ),
).version as string

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxtjs/i18n', '@nuxtjs/seo'],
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
  },
  schemaOrg: {
    enabled: false,
  },
  linkChecker: {
    enabled: false,
  },

  site: { url: baseUrl, name: appName },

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
        // additional icons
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
    baseUrl,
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
