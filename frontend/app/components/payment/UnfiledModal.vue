<script setup lang="ts">
import { DateTime } from 'luxon'
import { unfiledPayments, type Payment } from '~/lib/payments'

const { localeProperties } = useI18n()

// true while we ask whether to keep the payments for later or discard them all
const closing = ref(false)
useModalHistory(closing)
// the payment we ask the user to confirm discarding
const discarding = ref<Payment | null>(null)
const confirmingDiscard = computed({
  get: () => discarding.value !== null,
  set: (value) => {
    if (!value) {
      discarding.value = null
    }
  },
})
useModalHistory(confirmingDiscard)

const open = computed({
  get: () => unfiledPayments.value !== null,
  set: (value) => {
    if (!value) {
      closing.value = true
    }
  },
})
useModalHistory(open)

const wallets = computed(
  () =>
    unfiledPayments.value?.wallets.map((wallet) => ({
      value: wallet.id,
      label: wallet.name,
    })) ?? [],
)

/**
 * Get the time and card of a payment, for the line under its merchant
 */
function details(payment: Payment) {
  const time = DateTime.fromJSDate(payment.at).toLocaleString(
    DateTime.DATETIME_MED,
    { locale: localeProperties.value.language },
  )
  return [time, payment.card].filter(Boolean).join(' · ')
}

function discard() {
  const payment = discarding.value
  discarding.value = null
  if (payment) {
    unfiledPayments.value?.discard(payment)
  }
}

function close(outcome: 'later' | 'discard') {
  closing.value = false
  unfiledPayments.value?.close(outcome)
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.paymentUnfiledModal.title')"
    :description="$t('components.paymentUnfiledModal.description')"
  >
    <template #body>
      <ul class="flex flex-col gap-3">
        <li
          v-for="payment in unfiledPayments?.payments ?? []"
          :key="payment.id"
          class="flex items-center gap-2"
        >
          <div class="flex min-w-0 grow flex-col">
            <span class="truncate">
              {{
                payment.merchant ??
                $t('components.paymentUnfiledModal.noMerchant')
              }}
            </span>
            <span class="text-muted truncate text-sm">
              {{ details(payment) }}
            </span>
          </div>
          <span class="shrink-0 tabular-nums">
            {{
              payment.amount ?? $t('components.paymentUnfiledModal.noAmount')
            }}
          </span>
          <IconButton
            v-if="wallets.length === 1"
            :label="$t('components.paymentUnfiledModal.record')"
            square
            variant="soft"
            icon="material-symbols:check-rounded"
            @click="unfiledPayments?.pick(payment, wallets[0]!.value)"
          />
          <MenuSelect
            v-else
            :model-value="''"
            :items="wallets"
            :title="$t('components.paymentUnfiledModal.choose')"
            @update:model-value="
              (walletId) => unfiledPayments?.pick(payment, walletId)
            "
          >
            <IconButton
              :label="$t('components.paymentUnfiledModal.choose')"
              square
              variant="soft"
              icon="material-symbols:check-rounded"
            />
          </MenuSelect>
          <IconButton
            :label="$t('components.paymentUnfiledModal.discard')"
            color="neutral"
            variant="soft"
            square
            icon="material-symbols:close-rounded"
            @click="discarding = payment"
          />
        </li>
      </ul>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingDiscard"
    :title="$t('components.paymentUnfiledModal.discardTitle')"
  >
    <template #body>
      <p>{{ $t('components.paymentUnfiledModal.discardDescription') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton color="error" block @click="discard()">
          {{ $t('components.paymentUnfiledModal.discard') }}
        </UButton>
        <UButton
          color="neutral"
          variant="subtle"
          block
          @click="discarding = null"
        >
          {{ $t('general.cancel') }}
        </UButton>
      </div>
    </template>
  </UModal>

  <UModal
    v-model:open="closing"
    :title="$t('components.paymentUnfiledModal.closeTitle')"
  >
    <template #body>
      <p>{{ $t('components.paymentUnfiledModal.closeDescription') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton color="error" block @click="close('discard')">
          {{ $t('components.paymentUnfiledModal.discardAll') }}
        </UButton>
        <UButton color="neutral" variant="subtle" block @click="close('later')">
          {{ $t('components.paymentUnfiledModal.later') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
