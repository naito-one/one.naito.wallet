import { eq } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { DEFAULT_CURRENCY } from '~/lib/accounts'

/**
 * The currency a wallet reports in, which its totals are shown in and a new account of it starts on
 *
 * Reads `DEFAULT_CURRENCY` while the row hasn't arrived, so a page shows an amount rather than waiting on a symbol. Every wallet page is shown under the wallet layout, which holds the `wallets` stream open, so no page has to declare it
 */
export default function useWalletCurrency(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

  const wallets = liveIncrementalQuery(
    () =>
      db
        .select({ id: schema.wallets.id, currency: schema.wallets.currency })
        .from(schema.wallets)
        .where(eq(schema.wallets.id, id())),
    schema.wallets.id,
  )

  return computed(() => wallets.rows.value?.[0]?.currency || DEFAULT_CURRENCY)
}
