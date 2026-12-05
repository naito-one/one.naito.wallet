import type { InjectionKey } from 'vue'
import type * as schema from '~/db/schema'
import { DEFAULT_CURRENCY } from '~/lib/currencies'

/**
 * The wallet of the route's walletId, which the wallet layout provides. Undefined until its row arrives
 */
export const routeWalletKey: InjectionKey<Ref<schema.Wallet | undefined>> =
  Symbol('routeWallet')

/**
 * Get the main currency of the route's wallet, with its rate and decimals (see `wallets`). Undefined until the wallet's row is stored
 *
 * Reads the row the wallet layout already queries, so the currency is known as soon as the wallet's name is
 */
export default function useMainCurrency() {
  const wallet = inject(routeWalletKey)!

  return computed(
    () =>
      wallet.value && {
        currency: wallet.value.currency || DEFAULT_CURRENCY,
        rate: wallet.value.rate,
        decimals: wallet.value.decimals,
      },
  )
}
