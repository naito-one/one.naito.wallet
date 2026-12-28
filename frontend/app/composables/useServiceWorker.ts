import { Duration } from 'luxon'
import { NaitoOneLink } from '#components'
import { hasWebcat } from '~/lib/webcat'

const TOAST_ID = 'app-update'

/**
 * How often we ask the server for a new version. Browsers only ask on navigation, and an installed app left open may never navigate
 */
const UPDATE_CHECK_INTERVAL = Duration.fromObject({ hours: 1 }).toMillis()

/**
 * Install the service worker that keeps the app working offline, and offer each new version once it is downloaded
 *
 * Accepting reloads every open tab into the new version, so tabs sharing the local database never run two versions at once. Called from `app.vue`
 */
export default function useServiceWorker() {
  const toast = useToast()
  const { t } = useI18n()

  // caching would only serve stale code from the dev server. the native apps already carry their files
  if (
    import.meta.dev ||
    import.meta.native ||
    !('serviceWorker' in navigator)
  ) {
    return
  }

  const offer = (worker: ServiceWorker) =>
    toast.add({
      id: TOAST_ID,
      title: t('general.appUpdate.title'),
      // a link, not an action. Every action closes the toast, and the reload button would go with it
      description: () =>
        h('span', [
          t('general.appUpdate.description'),
          ' ',
          h(NaitoOneLink, { page: 'changelog' }, () =>
            t('general.appUpdate.changelog'),
          ),
        ]),
      color: 'info',
      icon: 'material-symbols:rocket-launch-outline-rounded',
      duration: 0,
      // the user can delay the update, but not dismiss it
      close: false,
      actions: [
        {
          label: t('general.appUpdate.reload'),
          size: 'md',
          onClick: () => worker.postMessage('skipWaiting'),
        },
      ],
    })

  // the first worker takes control without changing the code the page runs. Only a later version needs a reload
  let controller = navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controller) location.reload()
    controller = navigator.serviceWorker.controller
  })

  // after the app is up, so the download doesn't slow its start
  onNuxtReady(async () => {
    // sw.js answers less when the extension is there
    const webcat = hasWebcat()
    const registration = await navigator.serviceWorker.register(
      webcat ? '/sw.js?webcat' : '/sw.js',
    )
    if (registration.waiting && controller) offer(registration.waiting)
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && controller) offer(worker)
      })
    })
    // after a deploy, the extension would replace every open tab with an error page when we ask for the new sw.js. Browsers also ask on navigation, which is safe because the extension updates its manifest for the page first
    if (webcat) {
      return
    }
    setInterval(() => registration.update(), UPDATE_CHECK_INTERVAL)
    // the browser freezes or slows the timers of a hidden page. We check again when the app comes back to the front
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update()
    })
  })
}
