import { computed, shallowRef } from 'vue'
import type { users } from './client'
import { NetworkError } from './errors'
import { authenticatedClient, lockedSession, session } from './session'

/**
 * What the server says about the payments of the stored session's user. Null without a session, and until the server answers
 *
 * A shallow ref, so every answer triggers its watchers, even one equal to the last
 */
export const subscription = shallowRef<users.CurrentUser | null>(null)

/**
 * True if the server says the account has no time paid, the grace period excluded. It can't change who its wallets are shared with or its password then, since both start a key rotation
 *
 * False until the server answers, so a control isn't blocked by a check that hasn't run. The server refuses the change anyway
 */
export const unpaid = computed(() => subscription.value?.paid === false)

/**
 * Ask the server again. Keeps the last answer while the server can't be reached
 */
export async function refreshSubscription() {
  const userId = (session.value ?? lockedSession.value)?.userId
  if (!userId) {
    subscription.value = null
    return
  }
  try {
    const current = await authenticatedClient().users.getCurrent()
    // the user may have logged out while we waited
    if ((session.value ?? lockedSession.value)?.userId === userId) {
      subscription.value = current
    }
  } catch (err) {
    if (!(err instanceof NetworkError)) {
      throw err
    }
  }
}
