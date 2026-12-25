<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { reviewedPayment } from '~/lib/payments'

const props = defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  debts: DebtWithBalance[]
  /**
   * Account a new entry is booked on, or null for the first one
   */
  accountId?: string | null
}>()

const openForm = ref(false)
const sides = useInlineSides()

// an Apple Pay payment the user wants to check, once its wallet's accounts are loaded
const payment = computed(() => {
  const reviewed = reviewedPayment.value
  return reviewed?.review.walletId === props.walletId &&
    props.accounts.some((one) => one.id === reviewed.review.input.accountId)
    ? reviewed
    : null
})
watch(payment, (value) => {
  if (value) {
    openForm.value = true
  }
})

let saved = false
// true while we ask whether to keep or discard the payment of the form the user closed
const closingPayment = ref(false)
useModalHistory(closingPayment)
watch(openForm, (value) => {
  if (value || !payment.value) {
    return
  }
  if (saved) {
    saved = false
    endPayment('saved')
  } else {
    closingPayment.value = true
  }
})
// leaving the page closes this confirmation. The payment then stays for later
watch(closingPayment, (value) => {
  if (!value && payment.value) {
    endPayment('later')
  }
})

// a payment the user left the page with comes back next time
onBeforeUnmount(() => {
  if (payment.value) {
    endPayment('later')
  }
})

function endPayment(outcome: 'saved' | 'later' | 'discard') {
  const current = payment.value
  reviewedPayment.value = null
  closingPayment.value = false
  current?.done(outcome)
}
</script>

<template>
  <IconButton
    :label="
      $t(
        accounts.length === 0
          ? 'general.requiresAccount'
          : 'components.recordCreateButton.open',
      )
    "
    :tooltip="{ content: { side: sides.start } }"
    square
    class="fixed inset-e-8 bottom-[calc(var(--fab-bottom,4.5rem)+var(--safe-bottom))] z-20 rounded-full p-5 shadow-lg print:hidden"
    :disabled="accounts.length === 0"
    @click="openForm = true"
    icon="material-symbols:add-rounded"
    :ui="{ leadingIcon: 'size-5!' }"
  />

  <RecordFormModal
    v-model:open="openForm"
    :wallet-id="walletId"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :debts="debts"
    :account-id="accountId"
    :record="null"
    :record-labels="[]"
    :payment="payment?.review.input"
    @saved="saved = true"
  />
  <UModal
    v-model:open="closingPayment"
    :title="$t('components.recordCreateButton.paymentClosedTitle')"
  >
    <template #body>
      <p>{{ $t('components.recordCreateButton.paymentClosedDescription') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          variant="subtle"
          block
          @click="endPayment('later')"
        >
          {{ $t('components.recordCreateButton.later') }}
        </UButton>
        <UButton color="error" block @click="endPayment('discard')">
          {{ $t('components.recordCreateButton.discard') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
