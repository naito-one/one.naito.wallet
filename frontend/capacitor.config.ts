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
}

export default config
