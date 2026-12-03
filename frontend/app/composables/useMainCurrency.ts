import { eq } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { DEFAULT_CURRENCY } from '~/lib/currencies'

/**
 * Get the main currency of a wallet, with its rate and decimals (see `wallets`). Undefined until the wallet's row is stored
 *
 * The wallet layout declares the `wallets` stream, so pages don't have to
 */
export default function useMainCurrency(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)

  const wallets = liveIncrementalQuery(
    () =>
      db
        .select({
          id: schema.wallets.id,
          currency: schema.wallets.currency,
          rate: schema.wallets.rate,
          decimals: schema.wallets.decimals,
        })
        .from(schema.wallets)
        .where(eq(schema.wallets.id, id.value)),
    schema.wallets.id,
  )

  return computed(() => {
    const wallet = wallets.rows.value?.[0]
    return (
      wallet && {
        currency: wallet.currency || DEFAULT_CURRENCY,
        rate: wallet.rate,
        decimals: wallet.decimals,
      }
    )
  })
}
