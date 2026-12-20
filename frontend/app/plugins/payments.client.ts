import { until, useDocumentVisibility } from '@vueuse/core'
import { DateTime } from 'luxon'
import { db, liveIncrementalQuery, whenDatabaseReady } from '~/db/database'
import * as schema from '~/db/schema'
import {
  hasPaymentActions,
  paymentFiles,
  writePaymentAccounts,
} from '~/lib/paymentFiles'
import {
  paymentAccountsQuery,
  paymentReview,
  reviewedPayment,
  takePayments,
  unfiledPayments,
  type Payment,
  type PaymentReview,
  type RecordedPayments,
} from '~/lib/payments'
import { defaultRecordFilter, recordFilterQuery } from '~/lib/recordFilter'
import { loggedOut, session } from '~/lib/session'
import { CUSTOM } from '~/lib/spans'
import { closeTip } from '~/lib/tips'

// the iOS app records the Apple Pay payments its actions queued, see `lib/payments.ts` and `PaymentIntents.swift`
export default defineNuxtPlugin(async (nuxtApp) => {
  if (!(await hasPaymentActions())) {
    return
  }
  const router = useRouter()
  const toast = useToast()
  // useI18n needs a component
  const { t } = nuxtApp.$i18n

  const userId = computed(() => session.value?.userId ?? null)
  // a locked session can't read its wallets yet. Without an account, the wallets on the phone are the user's
  const unlocked = computed(() => Boolean(session.value) || loggedOut.value)

  // the actions offer these accounts, even while the app isn't running
  const accounts = liveIncrementalQuery(
    () => paymentAccountsQuery(db, userId.value),
    schema.accounts.id,
  )
  watch([accounts.rows, unlocked], ([rows, ready]) => {
    if (rows && ready) {
      writePaymentAccounts(rows).catch((e) =>
        console.error('Failed to store the accounts the actions offer', e),
      )
    }
  })

  function showRecorded(batch: RecordedPayments) {
    const wallet = accounts.rows.value?.find(
      (one) => one.walletId === batch.walletId,
    )
    toast.add({
      title: t(
        'general.paymentsRecorded.title',
        { wallet: wallet?.walletName ?? '', n: batch.count },
        batch.count,
      ),
      color: 'success',
      icon: 'material-symbols:contactless-outline-rounded',
      duration: 0,
      actions: [
        {
          label: t('general.paymentsRecorded.show'),
          size: 'md',
          to: {
            path: `/wallets/${batch.walletId}/records`,
            query: recordFilterQuery({
              ...defaultRecordFilter(),
              accountIds: batch.accountIds,
              spanIndex: CUSTOM,
              from: DateTime.fromJSDate(batch.from).toISODate()!,
              to: DateTime.fromJSDate(batch.to).toISODate()!,
            }),
          },
        },
      ],
    })
  }

  /**
   * Show the record form filled from the payment, until the user saves it or closes it
   */
  async function review(one: PaymentReview) {
    // the form on the page we leave would open the payment, then keep it for later as that page unmounts
    await router.push(`/wallets/${one.walletId}/records`)
    return new Promise<'saved' | 'later' | 'discard'>((resolve) => {
      reviewedPayment.value = {
        review: one,
        done(outcome) {
          if (outcome === 'later') {
            resolve(outcome)
            return
          }
          paymentFiles
            .remove([one.payment.id])
            .catch((e) =>
              console.error('Failed to take a payment off the queue', e),
            )
            .finally(() => resolve(outcome))
        },
      }
    })
  }

  /**
   * Have the user put each payment without an account in a wallet, through the record form
   *
   * The list opens again after each form, unless only the payment the user just kept for later is left
   */
  async function file(payments: Payment[]) {
    let left = payments
    let keptForLater: Payment | null = null
    function remove(gone: Payment[]) {
      left = left.filter((one) => !gone.includes(one))
      paymentFiles
        .remove(gone.map((one) => one.id))
        .catch((e) => console.error('Failed to take payments off the queue', e))
    }
    const wallets = new Map(
      (accounts.rows.value ?? []).map((one) => [one.walletId, one.walletName]),
    )
    // with one wallet and one payment, the list would only ask to confirm the obvious
    const only = wallets.size === 1 ? [...wallets.keys()][0]! : null
    while (left.some((one) => one !== keptForLater)) {
      const choice =
        only && left.length === 1
          ? { payment: left[0]!, walletId: only }
          : await new Promise<{
              payment: Payment
              walletId: string
            } | null>((resolve) => {
              const end = (
                value: { payment: Payment; walletId: string } | null,
              ) => {
                unfiledPayments.value = null
                resolve(value)
              }
              const show = () => {
                unfiledPayments.value = {
                  payments: left,
                  wallets: [...wallets].map(([id, name]) => ({ id, name })),
                  pick: (payment, walletId) => end({ payment, walletId }),
                  discard(payment) {
                    remove([payment])
                    if (left.length > 0) {
                      show()
                    } else {
                      end(null)
                    }
                  },
                  close(outcome) {
                    if (outcome === 'discard') {
                      remove(left)
                    }
                    end(null)
                  },
                }
              }
              show()
            })
      if (!choice) {
        return
      }
      const outcome = await review(
        await paymentReview(
          db,
          choice.payment,
          choice.walletId,
          accounts.rows.value ?? [],
        ),
      )
      if (outcome === 'later') {
        keptForLater = choice.payment
      } else {
        left = left.filter((one) => one !== choice.payment)
        keptForLater = null
      }
    }
  }

  async function take() {
    await whenDatabaseReady()
    const queued = await paymentFiles.list()
    if (queued.length === 0) {
      return
    }
    // a wallet still catching up would look like it lost the chosen account
    const walletIds = [
      ...new Set(queued.flatMap((one) => (one.walletId ? [one.walletId] : []))),
    ]
    await until(
      () =>
        !nuxtApp.$sync.catchingUp(
          ['wallets', 'wallet_grants_held', 'accounts'],
          walletIds,
        ),
    ).toBe(true)
    if (!unlocked.value) {
      return
    }
    const { recorded, reviews, unfiled } = await takePayments(
      db,
      paymentFiles,
      userId.value,
    )
    // the user knows the actions, so the tip suggesting them is pointless
    closeTip('apple-pay').catch((e) =>
      console.error('Failed to close the Apple Pay tip', e),
    )
    recorded.forEach(showRecorded)
    // one at a time, and Later stops the rest until the app opens again
    for (const one of reviews) {
      if ((await review(one)) === 'later') {
        return
      }
    }
    if (unfiled.length > 0) {
      await file(unfiled)
    }
  }

  const visibility = useDocumentVisibility()
  const ready = computed(() => unlocked.value && visibility.value === 'visible')
  let taking = false
  let again = false
  /**
   * Take the queued payments. While a run waits for the user, we ask it to look again once it ends, since it only holds the payments it found when it started
   */
  async function look() {
    if (taking) {
      again = true
      return
    }
    taking = true
    again = true
    while (again && ready.value) {
      again = false
      try {
        await take()
      } catch (e) {
        console.error('Failed to take the queued Apple Pay payments', e)
      }
    }
    taking = false
  }
  // the actions send this event after queuing a payment, since the Review action opens the app before it writes its file
  window.addEventListener('nt1:payment', () => void look())
  // the sync plugin provides `$sync` after this one ran
  nuxtApp.hook('app:created', () => {
    // the actions run while the app is in the background, so we look each time it comes back
    watch(
      ready,
      (now) => {
        if (now) {
          void look()
        }
      },
      { immediate: true },
    )
  })
})
