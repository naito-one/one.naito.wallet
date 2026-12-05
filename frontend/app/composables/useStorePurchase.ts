import {
  buildStore,
  buySubscription,
  claimStorePurchases,
  freeTrial,
  storePlans,
  type StorePlan,
} from '~/lib/store'

/**
 * Key of the text saying how often a plan renews, by the unit of its period
 */
const RECURRENCE_KEYS = {
  day: 'daily',
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
} as const

/**
 * Load the subscription from this build's store, and buy or restore it with notifications for the user. Does nothing outside the store builds
 */
export default function useStorePurchase() {
  const { t } = useI18n()
  const toast = useToast()
  const failed = useErrorToast()

  /**
   * The plans of the subscription as the store sells them, shortest period first. Empty until the store answers, or if it doesn't sell any
   */
  const plans = shallowRef<StorePlan[]>([])
  /**
   * The plan the user picked. The longest by default
   */
  const plan = shallowRef<StorePlan | null>(null)
  const loading = ref(buildStore !== null)
  const buying = ref(false)

  onMounted(async () => {
    if (!buildStore) {
      return
    }
    try {
      plans.value = await storePlans()
      plan.value = plans.value.at(-1) ?? null
    } catch (err) {
      failed(t('pages.paywall.productFailed'), err)
    } finally {
      loading.value = false
    }
  })

  /**
   * Get how often `plan` renews, such as "Every 3 months". Empty if the store doesn't say
   */
  function recurrence(plan: StorePlan): string {
    const period = plan.base.subscriptionPeriod
    if (!period?.unitString || period.unitString === 'unknown') {
      return ''
    }
    return t(
      `general.recurrences.${RECURRENCE_KEYS[period.unitString]}`,
      period.numberOfUnits,
    )
  }

  /**
   * Get the text naming the free trial `plan` starts with, such as "3 days free". Empty if it has none
   */
  function trial(plan: StorePlan): string {
    const period = freeTrial(plan)?.subscriptionPeriod
    const days =
      period?.unitString === 'day'
        ? period.numberOfUnits
        : period?.unitString === 'week'
          ? period.numberOfUnits * 7
          : 0
    return days ? t('general.freeTrial', days) : ''
  }

  function warnOtherAccount(result: string | undefined) {
    if (result === 'other_account') {
      toast.add({
        title: t('general.storeOtherAccount.title'),
        description: t('general.storeOtherAccount.description'),
        color: 'warning',
        icon: 'material-symbols:warning-outline-rounded',
        duration: 0,
      })
    }
  }

  async function buy() {
    if (buying.value || !plan.value) {
      return
    }
    buying.value = true
    try {
      warnOtherAccount(await buySubscription(plan.value))
    } catch (err) {
      failed(t('pages.paywall.buyFailed'), err)
    } finally {
      buying.value = false
    }
  }

  /**
   * Send the server the subscriptions the store account holds, for a user who bought the subscription on another device
   */
  async function restore() {
    if (buying.value) {
      return
    }
    buying.value = true
    try {
      const result = await claimStorePurchases()
      if (result === 'none') {
        toast.add({
          title: t(`pages.paywall.nothingRestored.${buildStore}`),
          color: 'neutral',
          icon: 'material-symbols:info-outline-rounded',
        })
      }
      warnOtherAccount(result)
    } catch (err) {
      failed(t('pages.paywall.buyFailed'), err)
    } finally {
      buying.value = false
    }
  }

  return { plans, plan, loading, buying, buy, restore, recurrence, trial }
}
