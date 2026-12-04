import type { CapacitorConfig } from '@capacitor/cli'
import en from './i18n/locales/en'

const config: CapacitorConfig = {
  appId: 'one.naito.wallet',
  appName: en.nuxtSiteConfig.name,
  // built by `NATIVE=true nuxt generate`, see `nuxt.config.ts`
  webDir: '.output/public',
  // Tailwind 4 needs Chrome 111. an older Android WebView gets Capacitor's message asking to update it, instead of a broken page
  android: { minWebViewVersion: 111 },
}

export default config
