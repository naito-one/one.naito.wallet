import { secret } from 'encore.dev/config'

// one module, so tests replace every secret at once

/**
 * Key of the HMAC that derives the account token a store purchase carries. Never change it, or a purchase made before can't be restored on a new device
 */
export const StoreAccountKey = secret('StoreAccountKey')

/**
 * JSON key of the Google Cloud service account that reads and acknowledges Google Play subscriptions
 */
export const PlayServiceAccount = secret('PlayServiceAccount')

/**
 * Issuer id of the App Store Connect API key that reads App Store subscriptions
 */
export const AppStoreIssuerId = secret('AppStoreIssuerId')

/**
 * Id of the App Store Connect in-app purchase key
 */
export const AppStoreKeyId = secret('AppStoreKeyId')

/**
 * The in-app purchase key, as the PEM text of its `.p8` file
 */
export const AppStorePrivateKey = secret('AppStorePrivateKey')
