import { subscription } from '~/lib/subscription'

export default function useMakeDepositLabel() {
  const { t } = useI18n()
  return computed(() => {
    if (!subscription.value || !subscription.value.paidUntil) {
      return t('pages.subscription.offer.getStarted')
    }
    if (!subscription.value.paid) {
      return t('pages.subscription.offer.renew')
    }
    return t('pages.subscription.offer.extend')
  })
}
