import getRequestClient from '~/lib/getRequestClient'

// no store updates the APK on GitHub Releases, so it tells the user when the server runs a newer version, which is the latest release
export default defineNuxtPlugin(() => {
  if (import.meta.native !== 'open') {
    return
  }
  const current = useRuntimeConfig().public.appVersion
  // useI18n needs a component
  const { t } = useNuxtApp().$i18n
  const toast = useToast()
  getRequestClient()
    .health.check()
    .then(({ version }) => {
      if (newer(version, current)) {
        toast.add({
          title: t('general.updateToast.title', { version }),
          description: t('general.updateToast.description'),
          color: 'info',
          icon: 'i-material-symbols-download-rounded',
          duration: 10000,
          actions: [
            {
              label: t('general.updateToast.download'),
              to: 'https://github.com/naito-one/one.naito.wallet/releases/latest',
              target: '_blank',
            },
          ],
        })
      }
    })
    .catch((err) => console.warn('Could not check for a newer version', err))
})

/**
 * Returns true if version `a` comes after version `b`. Both are `X.Y.Z`
 */
function newer(a: string, b: string): boolean {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number))
  const index = x!.findIndex((part, i) => part !== y![i])
  return index !== -1 && x![index]! > (y![index] ?? 0)
}
