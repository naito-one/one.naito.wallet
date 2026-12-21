import { session } from '~/lib/session'
import { walletHasUnopenedRows } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { WALLET_TABLES } from '~/sync/registry'

/**
 * Download the rows of a wallet, for forking and exporting
 *
 * When some rows can't be downloaded, each of them warns the user and lets them continue
 */
export default function useWalletCompletion() {
  const { $sync } = useNuxtApp()

  /**
   * Returns true if the server can still send us the rest of the wallet
   *
   * Not if the app is offline, if access is revoked, if we have no key or an unverified issuer, or if a rotation blocks the streams
   */
  function canDownload(item: WalletItem): boolean {
    return Boolean(
      session.value &&
      $sync.status.online &&
      !$sync.status.offline &&
      !item.revoked &&
      !item.unopened &&
      item.hasKey &&
      !item.unverified &&
      !item.stuck &&
      (!item.rotating || item.rotatingHere),
    )
  }

  /**
   * Download the rest of the wallet if possible. Returns true if the device now holds all of it
   */
  async function completeWallet(item: WalletItem): Promise<boolean> {
    // a demo exists only on this device
    if (item.demo) {
      return true
    }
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
    // rows we couldn't open are missing from the wallet
    return !(await walletHasUnopenedRows(item.wallet.id))
  }

  return { canDownload, completeWallet }
}
