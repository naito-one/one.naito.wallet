import tailwindcss from '@tailwindcss/vite'

const appName = 'Naito Wallet'
// TODO: from env
const baseUrl = 'https://dev.wallet.naito.one'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxtjs/i18n', '@nuxtjs/seo'],
  // PGlite lives in the browser, so nothing can render on the server
  ssr: false,
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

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
    clientBundle: { scan: true },
    mode: 'svg',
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
