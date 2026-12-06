import type { ProviderName } from '../lib/shared'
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
