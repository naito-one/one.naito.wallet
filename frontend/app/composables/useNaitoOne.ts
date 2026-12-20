import { buildStore } from '~/lib/store'

/**
 * Root of the website. The dev deployment uses the latest upload of the website's `dev` branch
 */
const site =
  import.meta.appEnv === 'dev'
    ? 'https://dev-one-naito-www.twinkelmann.workers.dev'
    : 'https://naito.one'

/**
 * Languages of the website besides English, each served under a prefix such as `/fr`. Other UI languages get the English page
 */
const siteLocales = ['fr']

/**
 * Pages of the naito.one website the app links to. The documentation, the legal documents and the support desk live there rather than in the app
 */
const pages = {
  docs: '/wallet/docs',
  changelog: '/wallet/changelog',
  commitments: '/wallet/docs/start-here/our-commitments',
  leaving:
    '/wallet/docs/using-naito-wallet/import-export-backups#leaving-naito-wallet',
  applePay: '/wallet/docs/using-naito-wallet/apple-pay',
  noPasswordRecovery: '/wallet/docs/your-account#no-password-recovery',
  changingPassword: '/wallet/docs/your-account#changing-your-password',
  trustedDevices:
    '/wallet/docs/your-account/devices-offline-sync#trusted-and-untrusted-devices',
  secureChannels: '/wallet/docs/your-account/sharing-a-wallet#secure-channels',
  knownUsers: '/wallet/docs/your-account/sharing-a-wallet#known-users',
  keyRotations: '/wallet/docs/your-account/sharing-a-wallet#key-rotations',
  storageLimit: '/wallet/docs/your-account/subscription#why-100-mb-is-enough',
  support: '/support',
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  payment: '/legal/payment',
  storeSubscriptions: '/legal/store-subscriptions',
  legalNotice: '/legal/legal-notice',
} as const

export type NaitoOnePage = keyof typeof pages

/**
 * Get the URL of a page of the naito.one website, in the UI language when the website has it
 *
 * The Google Play and App Store apps open the store copy of the website. It never links to the prices or to paying outside the store
 */
export function useNaitoOne() {
  const { locale } = useI18n()
  return (page: NaitoOnePage) => {
    const prefix = siteLocales.includes(locale.value) ? `/${locale.value}` : ''
    return `${site}${prefix}${buildStore ? '/store' : ''}${pages[page]}`
  }
}
