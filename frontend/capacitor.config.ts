import type { CapacitorConfig } from '@capacitor/cli'
import en from './i18n/locales/en'

const config: CapacitorConfig = {
  appId: 'one.naito.wallet',
  appName: en.nuxtSiteConfig.name,
  // built by `NATIVE=true nuxt generate`, see `nuxt.config.ts`
  webDir: '.output/public',
}

export default config
