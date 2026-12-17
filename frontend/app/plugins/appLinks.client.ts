// greeting and invite links, and the payment provider sending the payer back, open the app on the same page, once the phone verified that the site names the app
export default defineNuxtPlugin(async () => {
  if (!import.meta.native) {
    return
  }
  const { App } = await import('@capacitor/app')
  const router = useRouter()

  function open(url: string | undefined) {
    if (!url) {
      return
    }
    const { protocol, pathname, search, hash } = new URL(url)
    // a file another app opened with the app, which the incoming file plugin handles
    if (protocol !== 'https:') {
      return
    }
    void router.push(pathname + search + hash)
  }

  const launch = await App.getLaunchUrl()
  // after the first navigation, which would replace ours
  void router.isReady().then(() => open(launch?.url))
  await App.addListener('appUrlOpen', ({ url }) => open(url))
})
