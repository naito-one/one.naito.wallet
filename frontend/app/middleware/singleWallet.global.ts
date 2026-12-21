import { readHomeSnapshot } from '~/lib/homeSnapshot'
import { lockedSession, loggedOut, session } from '~/lib/session'

let firstRoute = true

/**
 * Open the overview of the user's only wallet when the Android or iOS app starts on the home page
 *
 * Navigating to the home page in the app always shows it. The website always shows it too
 *
 * We read the home list saved by the last session, since the local database isn't ready yet. Without a saved list, such as after an update or a login, we stay on the home page
 */
export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.native) {
    return
  }
  const first = firstRoute
  firstRoute = false
  // a query asks the home page for something, such as `?export=`
  if (!first || to.path !== '/' || Object.keys(to.query).length > 0) {
    return
  }
  if (loggedOut.value) {
    return
  }
  const userId = (session.value ?? lockedSession.value)!.userId
  const rows = readHomeSnapshot(useRuntimeConfig().app.buildId, userId)
  if (rows?.length !== 1) {
    return
  }
  const { item } = rows[0]!
  // the home page shows a warning for each of these. The user has to see it
  const warned =
    item.unopened ||
    item.rotating ||
    item.stuck ||
    item.revoked ||
    item.unverified ||
    (item.held && !item.hasKey)
  // the home page is where the user leaves a demo for a wallet of their own
  if (item.owner && !warned && !item.demo) {
    return navigateTo(`/wallets/${item.wallet.id}`, { replace: true })
  }
})
