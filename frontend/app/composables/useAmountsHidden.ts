import { preferences } from '~/lib/preferences'
import { lockedSession } from '~/lib/session'

/**
 * Returns true if amounts are masked. We mask them when the user chose to hide them, and while the session is locked, because the unlock modal doesn't hide the page behind it
 */
export default function useAmountsHidden() {
  return computed(
    () => preferences.value.hideAmounts || lockedSession.value !== null,
  )
}
