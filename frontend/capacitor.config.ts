import type { CapacitorConfig } from '@capacitor/cli'
import en from './i18n/locales/en'

const config: CapacitorConfig = {
  appId: 'one.naito.wallet',
  appName: en.nuxtSiteConfig.name,
  // built by `NATIVE=<build> nuxt generate`, see `nuxt.config.ts`
  webDir: '.output/public',
  // Tailwind 4 needs Chrome 111. an older Android WebView gets Capacitor's message asking to update it, instead of a broken page
  android: { minWebViewVersion: 111 },
  // the splash screen's colour, until the page draws its own background
  backgroundColor: '#1d161e',
  plugins: {
    // StoreKit hands a purchase back until we finish it, which we do once the server claimed it
    NativePurchases: { autoFinishTransactions: false },
  },
  // the app loads the dev server instead of its bundled pages. see `scripts/android.sh --live`
  ...(process.env.LIVE_RELOAD && {
    server: { url: 'http://localhost:3000', cleartext: true },
  }),
}

export default config
