import { Duration } from 'luxon'
import { lockedSession, session } from '~/lib/session'
import {
  buildStore,
  claimStorePurchases,
  endOfflineTrial,
  offlineAllowed,
} from '~/lib/store'
import { refreshSubscription, subscription } from '~/lib/subscription'

/**
 * How long opening a page waits for the server's first answer about the subscription, in ms
 */
const SUBSCRIPTION_WAIT = Duration.fromObject({ seconds: 2 }).toMillis()

export default defineNuxtPlugin(() => {
  if (!buildStore) {
    return
  }

  // at each start and login, so a purchase interrupted before its claim still counts, and a renewal the server missed is caught up
  watch(
    () => session.value?.userId,
    (userId) => {
      if (userId) {
        claimStorePurchases().catch((err) =>
          console.warn('Failed to send the store purchases to the server', err),
        )
      }
    },
    { immediate: true },
  )

  watch(
    () => session.value ?? lockedSession.value,
    (held) => {
      if (held) {
        endOfflineTrial()
      }
    },
    { immediate: true },
  )

  const router = useRouter()

  // once the trial without an account ends, the store apps need one. a locked session is unlocked in place, see layouts/default.vue
  router.beforeEach(async (to) => {
    if (!session.value && !lockedSession.value) {
      if (!offlineAllowed() && to.path !== '/login' && to.path !== '/signup') {
        return { path: '/login', query: { redirect: to.fullPath } }
      }
      return
    }
    // until the server first answers, we ask it before opening a page, so a locked account never sees the page it asked for
    // a slow server only costs that page showing before the paywall
    if (!subscription.value) {
      await Promise.race([
        refreshSubscription().catch((err) =>
          console.error('Failed to load the subscription', err),
        ),
        new Promise((resolve) => setTimeout(resolve, SUBSCRIPTION_WAIT)),
      ])
    }
    if (subscription.value?.readable === false && to.path !== '/paywall') {
      return { path: '/paywall', replace: true }
    }
  })

  // the store apps open on the paywall while the account can't read its data. a read window opened by support lets the user in to export it
  watch(
    [subscription, () => router.currentRoute.value.path],
    ([value, path]) => {
      if (!value) {
        return
      }
      if (!value.readable && path !== '/paywall') {
        return navigateTo('/paywall', { replace: true })
      }
      if (value.readable && path === '/paywall') {
        return navigateTo('/', { replace: true })
      }
    },
    { immediate: true },
  )
})
