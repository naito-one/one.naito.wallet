import getRequestClient from '~/lib/getRequestClient'
import { APP_STORE_ID, buildStore } from '~/lib/store'

// the server runs the latest release, so a device running an older version is told to update before it falls too far behind
export default defineNuxtPlugin(() => {
  if (!import.meta.native) {
    return
  }
  const current = useRuntimeConfig().public.appVersion
  // useI18n needs a component
  const { t } = useNuxtApp().$i18n
  const toast = useToast()

  async function check() {
    const { version } = await getRequestClient().health.check()
    if (!newer(version, current)) {
      return
    }
    if (!buildStore) {
      toast.add({
        title: t('general.updateToast.title', { version }),
        description: t('general.updateToast.description.github'),
        color: 'info',
        icon: 'i-material-symbols-download-rounded',
        duration: 10000,
        actions: [
          {
            label: t('general.updateToast.download'),
            to: 'https://github.com/naito-one/one.naito.wallet/releases/latest',
            target: '_blank',
            size: 'md',
          },
        ],
      })
      return
    }
    // the server deploys a release before the store has reviewed or rolled it out, so we only point to an update the store already offers
    const { AppUpdate, AppUpdateAvailability } =
      await import('@capawesome/capacitor-app-update')
    const info = await AppUpdate.getAppUpdateInfo()
    if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) {
      return
    }
    toast.add({
      title: t('general.updateToast.title', { version }),
      description: t(`general.updateToast.description.${buildStore}`),
      color: 'info',
      icon: 'i-material-symbols-download-rounded',
      duration: 10000,
      actions: [
        {
          label: t('general.updateToast.update'),
          size: 'md',
          onClick: () => {
            AppUpdate.openAppStore({ appId: APP_STORE_ID }).catch((err) =>
              console.error('Could not open the store', err),
            )
          },
        },
      ],
    })
  }

  check().catch((err) =>
    console.warn('Could not check for a newer version', err),
  )
})

/**
 * Returns true if version `a` comes after version `b`. Both are `X.Y.Z`
 */
function newer(a: string, b: string): boolean {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number))
  const index = x!.findIndex((part, i) => part !== y![i])
  return index !== -1 && x![index]! > (y![index] ?? 0)
}
