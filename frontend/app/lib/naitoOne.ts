import { buildStore } from './store'

/**
 * Root of the website, which the dev deployment takes from the website's preview. The Google Play and App Store apps open its store copy, which never links to the prices or to paying outside the store
 */
const site =
  import.meta.appEnv === 'dev'
    ? 'https://one-naito-www.twinkelmann.workers.dev'
    : 'https://naito.one'
const origin = buildStore ? `${site}/store` : site

/**
 * Pages of the Naito One website the app links to. The documentation, the legal documents and the support desk live there rather than in the app
 */
export const naitoOne = {
  docs: `${origin}/wallet/docs`,
  changelog: `${origin}/wallet/changelog`,
  commitments: `${origin}/wallet/docs/start-here/our-commitments`,
  leaving: `${origin}/wallet/docs/using-naito-wallet/import-export-backups#leaving-naito-wallet`,
  noPasswordRecovery: `${origin}/wallet/docs/your-account#no-password-recovery`,
  changingPassword: `${origin}/wallet/docs/your-account#changing-your-password`,
  trustedDevices: `${origin}/wallet/docs/your-account/devices-offline-sync#trusted-and-untrusted-devices`,
  secureChannels: `${origin}/wallet/docs/your-account/sharing-a-wallet#secure-channels`,
  knownUsers: `${origin}/wallet/docs/your-account/sharing-a-wallet#known-users`,
  keyRotations: `${origin}/wallet/docs/your-account/sharing-a-wallet#key-rotations`,
  storageLimit: `${origin}/wallet/docs/your-account/subscription#why-100-mb-is-enough`,
  support: `${origin}/support`,
  terms: `${origin}/legal/terms`,
  privacy: `${origin}/legal/privacy`,
  payment: `${origin}/legal/payment`,
  storeSubscriptions: `${origin}/legal/store-subscriptions`,
  legalNotice: `${origin}/legal/legal-notice`,
} as const

export type NaitoOnePage = keyof typeof naitoOne
