<script setup lang="ts">
import { DateTime } from 'luxon'
import { db } from '~/db/database'
import { queuePayments } from '~/lib/paymentFiles'
import {
  paymentAccountsQuery,
  type Payment,
  type PaymentAccount,
} from '~/lib/payments'
import { session } from '~/lib/session'

const failed = useErrorToast()

/**
 * A kind of payment the app handles differently
 */
interface Kind {
  label: string
  /**
   * Get the payments to queue, from the accounts the actions offer, ordered by wallet
   */
  payments(accounts: PaymentAccount[]): Partial<Payment>[]
}

// the first account of the user's first wallet, and one of another wallet if they have one
const first = (accounts: PaymentAccount[]) => accounts[0]
const second = (accounts: PaymentAccount[]) =>
  accounts.find((one) => one.walletId !== accounts[0]?.walletId) ?? accounts[0]

const KINDS: Kind[] = [
  { label: 'Saved without asking', payments: () => [{}] },
  { label: 'Review', payments: () => [{ review: true }] },
  { label: 'No amount', payments: () => [{ amount: null }] },
  {
    label: 'Other currency',
    payments: (accounts) => [
      { currency: first(accounts)?.currency === 'USD' ? 'EUR' : 'USD' },
    ],
  },
  { label: 'Other', payments: () => [{ walletId: null, accountId: null }] },
  {
    label: 'Other, for two wallets',
    payments: (accounts) => [
      { walletId: null, accountId: null, merchant: 'Bookshop' },
      {
        walletId: null,
        accountId: null,
        merchant: 'Garage',
        card: second(accounts)?.accountName ?? 'Visa',
      },
    ],
  },
]

// the label of the kind being queued
const busy = ref<string | null>(null)

/**
 * Queue the payments of one kind, made now, on the user's first account unless the kind says otherwise
 */
async function queue(kind: Kind) {
  busy.value = kind.label
  try {
    const accounts = await paymentAccountsQuery(
      db,
      session.value?.userId ?? null,
    )
    const account = first(accounts)
    const at = DateTime.now().startOf('second')
    await queuePayments(
      kind.payments(accounts).map((fields, index) => ({
        id: crypto.randomUUID(),
        amount: '4.50',
        currency: account?.currency ?? 'CHF',
        merchant: 'Café du Coin',
        card: account?.accountName ?? 'Revolut Mastercard',
        walletId: account?.walletId ?? null,
        accountId: account?.accountId ?? null,
        review: false,
        // the import tells payments apart by their second
        at: at.minus({ seconds: index }).toJSDate(),
        ...fields,
      })),
    )
  } catch (e) {
    failed('Failed to queue test payments', e)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <UButton
      v-for="kind in KINDS"
      :key="kind.label"
      color="neutral"
      variant="subtle"
      icon="material-symbols:contactless-outline-rounded"
      :loading="busy === kind.label"
      :disabled="busy !== null"
      @click="queue(kind)"
    >
      {{ kind.label }}
    </UButton>
  </div>
</template>
