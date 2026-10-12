import { session } from '~/lib/session'
import { walletHasUnopenedRows } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { WALLET_TABLES } from '~/sync/registry'

/**
 * Download every row of a wallet this device can still get, for an operation that reads the whole of one
 *
 * Forking and exporting both need a complete local copy, and both carry on without one rather than refusing: a copy or a file holding what this device holds is better than none, as long as the user is told
 */
export default function useWalletCompletion() {
  const { $sync } = useNuxtApp()

  /**
   * Whether the server can still complete what this device holds of the wallet
   *
   * Once access is revoked nothing can be downloaded any more, and a wallet we hold no key for was never readable, so in both cases what is stored here is all there will ever be. A wallet whose issuer we have to verify downloads rows we can't open, which is no better. The streams of a wallet another session is rotating are refused until it ends, and so are those of one whose rotation this device left behind in a session that ended
   */
  function canDownload(item: WalletItem): boolean {
    return Boolean(
      session.value &&
      $sync.status.online &&
      !item.revoked &&
      !item.unopened &&
      item.hasKey &&
      !item.unverified &&
      !item.stuck &&
      (!item.rotating || item.rotatingHere),
    )
  }

  /**
   * Settles the tables of the given wallet if it can be downloaded, then returns true if the device now holds every piece of the wallet
   */
  async function completeWallet(item: WalletItem): Promise<boolean> {
    if (!canDownload(item)) {
      return false
    }
    try {
      await $sync.settle(WALLET_TABLES, [item.wallet.id])
    } catch (e) {
      console.warn(
        `Could not download the whole of wallet ${item.wallet.id}`,
        e,
      )
      return false
    }
    // a row the streams delivered that we couldn't open is kept apart from the wallet's contents, so it is missing whatever the streams downloaded
    return !(await walletHasUnopenedRows(item.wallet.id))
  }

  return { canDownload, completeWallet }
}
