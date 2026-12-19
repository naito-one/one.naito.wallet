import { secret } from 'encore.dev/config'

// one module, so tests replace every secret at once

/**
 * Name of the Payrexx instance that takes the payments. It is the subdomain of its `payrexx.com` address
 */
export const PayrexxInstance = secret('PayrexxInstance')

/**
 * API key of the Payrexx instance. Payrexx shows it under "API & Plugins"
 */
export const PayrexxApiKey = secret('PayrexxApiKey')

/**
 * Signing key of the Payrexx instance's webhook. Payrexx signs each delivery with it
 */
export const PayrexxWebhookKey = secret('PayrexxWebhookKey')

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
 * Token the naito.one website sends in `X-Admin-Token` to credit IBAN and cash deposits
 */
export const AdminToken = secret('AdminToken')
