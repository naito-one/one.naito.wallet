import { PROVIDERS, type ProviderName } from '../lib/shared'
import { btcpayConfigured } from './btcpay'
import { postFinanceConfigured } from './postfinance'

/**
 * Returns true if the secrets the calls to `provider` need are set
 */
export function providerConfigured(provider: ProviderName): boolean {
  return provider === 'postfinance'
    ? postFinanceConfigured()
    : btcpayConfigured()
}

/**
 * Returns true if any payment provider is configured. Without one nobody can pay, so every account syncs for free. This is the default for someone self-hosting for personal or internal use
 */
export function paymentsOn(): boolean {
  return PROVIDERS.some(providerConfigured)
}
