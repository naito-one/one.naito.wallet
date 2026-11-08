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
 * Token the Naito One website sends in `X-Admin-Token` to credit IBAN and cash deposits
 */
export const AdminToken = secret('AdminToken')
