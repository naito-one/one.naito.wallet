import { automationVersion } from '~/lib/paymentFiles'
import { closeTip, TIPS_OFF } from '~/lib/tips'

/**
 * Suggest the Apple Pay actions once, in the iOS app on a phone that can run the automation, to a user who records an expense by hand
 *
 * The tip counts as seen as soon as it shows, and once the app took a queued payment, so a user of the actions never sees it
 */
export default function usePaymentsTip() {
  const { seen } = useSeenTips()
  const { t } = useI18n()
  const toast = useToast()

  return async function suggest() {
    if (
      seen.value.has('apple-pay') ||
      seen.value.has(TIPS_OFF) ||
      (await automationVersion()) === null
    ) {
      return
    }
    await closeTip('apple-pay')
    toast.add({
      title: t('general.paymentsTip.title'),
      description: t('general.paymentsTip.description'),
      color: 'info',
      icon: 'material-symbols:contactless-outline-rounded',
      duration: 10000,
      actions: [
        {
          label: t('general.paymentsTip.setUp'),
          to: '/settings',
          size: 'md',
        },
      ],
    })
  }
}
