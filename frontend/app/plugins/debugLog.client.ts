import {
  clockOffset,
  installDebugLog,
  record,
  setOpenBetaEnd,
} from '~/lib/debugLog'
import getRequestClient from '~/lib/getRequestClient'

// records what the app does for the debug report, during the open beta. it runs before the plugins that start the app, so it sees their errors
export default defineNuxtPlugin(() => {
  installDebugLog()
  record(
    'boot',
    `${useRuntimeConfig().public.appVersion} ${import.meta.native || 'web'}`,
  )

  // the query's keys tell the filters apart, without their values. `modal` is how many overlays the back button closes
  useRouter().afterEach((to) => {
    const keys = Object.keys(to.query)
    const modal = history.state?.modal
    record(
      'route',
      [
        String(to.name),
        keys.length ? `query ${keys.join(',')}` : '',
        modal ? `modal ${modal}` : '',
      ]
        .filter(Boolean)
        .join(' '),
    )
  })

  // the server says whether the open beta runs, before anyone logs in
  const sent = Date.now()
  getRequestClient()
    .health.check()
    .then((health) => {
      const received = Date.now()
      clockOffset.value = new Date(health.now).getTime() - (sent + received) / 2
      // a server older than the debug report doesn't send it. That doesn't mean the beta ended
      if ('openBetaEnd' in health) {
        setOpenBetaEnd(
          health.openBetaEnd && new Date(health.openBetaEnd).toISOString(),
        )
      }
    })
    .catch((err) => console.warn('Could not check for the open beta', err))
})
