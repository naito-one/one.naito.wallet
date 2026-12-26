import { solidToast } from '~/utils'

/**
 * Warn the user when Instagram, Facebook or Messenger shows the web app in its own browser, whose storage is separate from the user's browser and may be wiped
 *
 * Called from `app.vue`, so it works on every page
 */
export default function useInAppBrowser() {
  const toast = useToast()
  const { t } = useI18n()

  if (!/Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent)) {
    return
  }

  // an intent link makes Android open the page in the default browser. iOS has no equivalent
  const openInBrowser = () => {
    location.href = `${location.href.replace(/^https?:/, 'intent:')}#Intent;scheme=https;action=android.intent.action.VIEW;end`
  }

  // the prerendered pages hold no toast, so we add it once they are hydrated
  onMounted(() =>
    toast.add({
      id: 'in-app-browser',
      title: t('general.inAppBrowser.title'),
      description: t('general.inAppBrowser.description'),
      color: 'warning',
      icon: 'material-symbols:warning-outline-rounded',
      duration: 0,
      ui: solidToast,
      actions: /Android/.test(navigator.userAgent)
        ? [
            {
              label: t('general.inAppBrowser.open'),
              color: 'neutral',
              variant: 'soft',
              size: 'md',
              // the app may block the link, and the user then needs the instructions
              closeOnClick: false,
              onClick: openInBrowser,
            },
          ]
        : [],
    }),
  )
}
