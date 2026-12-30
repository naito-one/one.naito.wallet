import type {
  Product,
  SKProductDiscount,
  Transaction,
} from '@capgo/native-purchases'
import { Duration } from 'luxon'
import { APIError, ErrCode } from './client'
import { authenticatedClient } from './session'
import { STORE_PRODUCT, type StoreName } from './shared'
import { refreshSubscription } from './subscription'

/**
 * The store this build sells the subscription through. Null outside the Google Play and App Store builds
 */
export const buildStore: StoreName | null =
  import.meta.native === 'play'
    ? 'google'
    : import.meta.native === 'ios'
      ? 'apple'
      : null

/**
 * Apple ID of the app in the App Store. Needed to open the app's page there
 */
export const APP_STORE_ID = '6848290949'

/**
 * Key of the end of the time a store app works without an account on this device, in browser storage
 */
const OFFLINE_TRIAL_KEY = 'nt1:wallet:offlineTrialEnd'

/**
 * How long a store app works without an account after its first start, in ms
 */
const OFFLINE_TRIAL = Duration.fromObject({ days: 3 }).toMillis()

/**
 * Get when this device stops working without an account. Null outside the store builds, where it always works without one
 *
 * The first call in a store build starts the trial. Reinstalling the app starts it again, which we accept
 */
export function offlineTrialEnd(): Date | null {
  if (!buildStore) {
    return null
  }
  let end = Number(localStorage.getItem(OFFLINE_TRIAL_KEY))
  if (!end) {
    end = Date.now() + OFFLINE_TRIAL
    localStorage.setItem(OFFLINE_TRIAL_KEY, String(end))
  }
  return new Date(end)
}

/**
 * Returns true if this device may be used without an account
 */
export function offlineAllowed(): boolean {
  const end = offlineTrialEnd()
  return end === null || end.getTime() > Date.now()
}

/**
 * End the trial without an account for good. Called once the device holds a session, since a store app never goes back to working without one
 */
export function endOfflineTrial() {
  if (buildStore) {
    // a fixed instant in the past, so setting the clock back doesn't start it again
    localStorage.setItem(OFFLINE_TRIAL_KEY, '1')
  }
}

/**
 * Load the purchases plugin. Imported on use, so the web app never downloads it
 */
const purchases = () => import('@capgo/native-purchases')

/**
 * Returns true when a local store build runs in a desktop browser, where the plugin knows no product. We show sample plans instead, so the purchase pages can be worked on
 */
async function usesSamplePlans(): Promise<boolean> {
  if (import.meta.appEnv !== 'local') {
    return false
  }
  const { Capacitor } = await import('@capacitor/core')
  return !Capacitor.isNativePlatform()
}

/**
 * A plan of the subscription, as the store sells it to this user
 */
export interface StorePlan {
  /**
   * The plan's regular price and period
   */
  base: Product
  /**
   * The store entry we buy. The plan's free trial offer when the user can take it on Google Play, `base` otherwise
   */
  offer: Product
}

/**
 * Get the free trial buying `offer` starts with. Null if it starts with a payment
 */
export function freeTrial(plan: StorePlan): SKProductDiscount | null {
  const intro = plan.offer.introductoryPrice
  // Google leaves out the offers this user can't take. Apple marks them INTRO_ELIGIBILITY_STATUS_INELIGIBLE. We compare with its value 1, so we don't load the plugin for the enum
  return intro?.price === 0 && plan.offer.introEligibility !== 1 ? intro : null
}

/**
 * Get a sample plan of the subscription, priced in CHF, with a free trial of 3 days
 */
function samplePlan(
  identifier: string,
  price: number,
  unitString: 'month' | 'year',
  numberOfUnits: number,
): StorePlan {
  const base: Product = {
    identifier,
    title: 'naito Wallet',
    description: '',
    price,
    priceString: `CHF ${price.toFixed(0)}`,
    currencyCode: 'CHF',
    currencySymbol: 'CHF',
    isFamilyShareable: false,
    subscriptionGroupIdentifier: '',
    subscriptionPeriod: { numberOfUnits, unit: 0, unitString },
    introductoryPrice: null,
    discounts: [],
  }
  const trial: SKProductDiscount = {
    identifier: 'trial',
    type: 0,
    price: 0,
    priceString: 'CHF 0',
    currencySymbol: 'CHF',
    currencyCode: 'CHF',
    paymentMode: 2,
    numberOfPeriods: 1,
    subscriptionPeriod: { numberOfUnits: 3, unit: 0, unitString: 'day' },
  }
  return { base, offer: { ...base, introductoryPrice: trial } }
}

/**
 * What claiming a purchase did
 *
 * - `claimed`: the subscription counts towards the account's paid time
 * - `other_account`: the subscription already pays for another account
 */
export type ClaimResult = 'claimed' | 'other_account'

/**
 * Get how long one period of a plan lasts, in ms. Zero if the store doesn't say
 */
function periodLength(plan: Product): number {
  const period = plan.subscriptionPeriod
  if (!period?.unitString || period.unitString === 'unknown') {
    return 0
  }
  return Duration.fromObject({
    [period.unitString]: period.numberOfUnits,
  }).toMillis()
}

/**
 * Get the plans of the subscription as the store sells them to this user, with their price in their currency, longest period first. Google Play sells one per base plan, the App Store only one
 */
export async function storePlans(): Promise<StorePlan[]> {
  if (await usesSamplePlans()) {
    return buildStore === 'google'
      ? [
          samplePlan('yearly', 36, 'year', 1),
          samplePlan('quarterly', 9, 'month', 3),
        ]
      : [samplePlan(STORE_PRODUCT, 37, 'year', 1)]
  }
  const { NativePurchases, PURCHASE_TYPE } = await purchases()
  const { products } = await NativePurchases.getProducts({
    productIdentifiers: [STORE_PRODUCT],
    productType: PURCHASE_TYPE.SUBS,
  })
  // Google lists each offer of a base plan as an entry of its own, the free trial among them. an offer's `identifier` is its base plan's
  return products
    .filter((product) => !product.offerId)
    .map((base) => {
      const trial = products.find(
        (product) =>
          product.offerId &&
          product.identifier === base.identifier &&
          product.introductoryPrice?.price === 0,
      )
      return { base, offer: trial ?? base }
    })
    .sort(
      (a, b) =>
        periodLength(b.base) - periodLength(a.base) ||
        a.base.identifier.localeCompare(b.base.identifier),
    )
}

/**
 * Tell the server about a purchase of this build's store, then finish it on iOS, so StoreKit stops handing it back
 *
 * A purchase the server refused for good is finished too. One the server couldn't check stays, so the next start sends it again
 */
async function claim(transaction: Transaction): Promise<ClaimResult> {
  // Google identifies a subscription by its purchase token, Apple by any of its transactions
  const id =
    buildStore === 'google'
      ? transaction.purchaseToken
      : transaction.transactionId
  if (!id) {
    throw new Error('The store gave a purchase without an id')
  }
  let result: ClaimResult = 'claimed'
  try {
    await authenticatedClient().stores.claim({
      store: buildStore!,
      id,
      sandbox: transaction.environment === 'Sandbox',
    })
  } catch (err) {
    if (!(err instanceof APIError)) {
      throw err
    }
    if (err.code === ErrCode.PermissionDenied) {
      result = 'other_account'
    } else if (err.code !== ErrCode.NotFound) {
      throw err
    }
  }
  // Google purchases are acknowledged by the server, and only once it accepted them, so Google refunds the ones it refused
  if (buildStore === 'apple') {
    const { NativePurchases } = await purchases()
    await NativePurchases.finishTransaction({
      transactionId: transaction.transactionId,
    })
  }
  return result
}

/**
 * Buy a plan of the subscription for the logged-in account
 *
 * @returns Undefined if the user cancelled the purchase
 */
export async function buySubscription(
  plan: StorePlan,
): Promise<ClaimResult | undefined> {
  // nothing to buy them from, so the purchase counts as cancelled
  if (await usesSamplePlans()) {
    return undefined
  }
  const { NativePurchases, PURCHASE_TYPE } = await purchases()
  const { token } = await authenticatedClient().stores.token()
  let transaction: Transaction
  try {
    transaction = await NativePurchases.purchaseProduct({
      productIdentifier: STORE_PRODUCT,
      // on Google Play, `identifier` holds the base plan and `offerToken` its offer
      planIdentifier: plan.offer.identifier,
      offerToken: plan.offer.offerToken,
      productType: PURCHASE_TYPE.SUBS,
      appAccountToken: token,
      autoAcknowledgePurchases: false,
    })
  } catch (err) {
    if (String(err).toLowerCase().includes('cancel')) {
      return undefined
    }
    throw err
  }
  const result = await claim(transaction)
  await refreshSubscription()
  return result
}

/**
 * Send the server every subscription the store account on this device holds. The app calls it at start, so a purchase interrupted before its claim still counts, and after the user asks to restore their purchases
 *
 * @returns `none` if the store account holds no running subscription, `other_account` if one belongs to another account
 */
export async function claimStorePurchases(): Promise<ClaimResult | 'none'> {
  const { NativePurchases, PURCHASE_TYPE } = await purchases()
  const { purchases: held } = await NativePurchases.getPurchases({
    productType: PURCHASE_TYPE.SUBS,
    // only the store account signed in now, and only the subscriptions still running
    onlyCurrentEntitlements: true,
  })
  const ours = held.filter(
    (purchase) => purchase.productIdentifier === STORE_PRODUCT,
  )
  if (ours.length === 0) {
    return 'none'
  }
  let result: ClaimResult = 'claimed'
  for (const purchase of ours) {
    if ((await claim(purchase)) === 'other_account') {
      result = 'other_account'
    }
  }
  await refreshSubscription()
  return result
}

/**
 * Open the store's page where the user manages or cancels their subscription
 */
export async function manageStoreSubscription() {
  const { NativePurchases } = await purchases()
  await NativePurchases.manageSubscriptions()
}
