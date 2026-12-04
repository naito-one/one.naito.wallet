import type { Ref } from 'vue'
import { unclaimedWallets } from '~/lib/wallet'

/**
 * Check the trust checkbox and lock it when this device holds wallets created without an account. Returns true once locked
 *
 * Logging in moves those wallets to the account. An untrusted device deletes them when the tab closes, so they would only exist on the server, and be lost with an account that is never paid
 */
export default function useForcedTrust(trusted: Ref<boolean>) {
  // the apps are always trusted, and don't show the checkbox
  if (import.meta.native) {
    trusted.value = true
  }
  const forced = ref(false)
  onMounted(async () => {
    if ((await unclaimedWallets()).length > 0) {
      forced.value = true
      trusted.value = true
    }
  })
  return forced
}
