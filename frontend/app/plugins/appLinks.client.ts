import { receiveFile } from '~/lib/incomingFile'

// the phone gives the app a URL when a greeting or invite link opens the app, or when the payment provider sends the payer back. We show the same page as the site. The phone only does this once it verified that the site names the app
// iOS also gives the app a URL for a file another app opened with it
// Capacitor keeps the URL that started the app for the first `appUrlOpen` listener, so this one is the only listener
export default defineNuxtPlugin(async (nuxtApp) => {
  if (!import.meta.native) {
    return
  }
  const { Capacitor } = await import('@capacitor/core')
  const { App } = await import('@capacitor/app')
  const router = useRouter()

  function failed(err: unknown) {
    console.error('Failed to open the URL the phone gave the app', err)
  }

  // the page of a link that arrived before Nuxt created the app. Nuxt goes to its first page again at that moment and would replace our navigation
  let early: string | undefined
  let created = false
  // this hook runs after Nuxt's own, and Nuxt only shows the app once it ended. So the app starts on the page of the link that started it
  nuxtApp.hook('app:created', async () => {
    created = true
    if (early) {
      await router.push(early).catch(failed)
    }
  })

  await App.addListener('appUrlOpen', ({ url }) => {
    const { protocol, pathname, search, hash } = new URL(url)
    if (protocol === 'https:') {
      const page = pathname + search + hash
      if (created) {
        router.push(page).catch(failed)
      } else {
        early = page
      }
    } else if (protocol === 'file:' && Capacitor.getPlatform() === 'ios') {
      // iOS copied the file into Documents/Inbox. Android gives its files to the incoming file plugin instead
      const name = decodeURIComponent(pathname.split('/').pop()!)
      receiveFile(url, name, '').catch(failed)
    }
  })
})
