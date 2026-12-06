import { secret } from 'encore.dev/config'

// one module, so tests replace every secret at once

/**
 * The PostFinance Checkout space that takes the payments
 */
export const PostFinanceSpaceId = secret('PostFinanceSpaceId')

/**
 * The id of the PostFinance Checkout application user we call the API as
 */
export const PostFinanceUserId = secret('PostFinanceUserId')

/**
 * The application user's authentication key, as PostFinance shows it, in base64
 */
export const PostFinanceAuthKey = secret('PostFinanceAuthKey')

/**
 * Base URL of the BTCPay Server that takes Bitcoin payments, without a trailing slash, such as `https://pay.naito.one`
 */
export const BTCPayUrl = secret('BTCPayUrl')

/**
 * The BTCPay store that takes the payments
 */
export const BTCPayStoreId = secret('BTCPayStoreId')

/**
 * A Greenfield API key of the store, allowed to create and view its invoices, and to change their status
 */
export const BTCPayApiKey = secret('BTCPayApiKey')

/**
 * The secret of the store's webhook, which BTCPay signs each delivery with
 */
export const BTCPayWebhookSecret = secret('BTCPayWebhookSecret')

/**
 * Token the Naito One website sends in `X-Admin-Token` to credit IBAN and cash deposits
 */
export const AdminToken = secret('AdminToken')
