<script setup lang="ts">
import { DateTime } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { isTransfer } from '~/lib/categories'
import { moneySign, type Money } from '~/lib/money'

const props = defineProps<{
  record: schema.Record
  account: AccountWithBalance
  category: schema.Category | undefined
  labels: schema.Label[]
  /**
   * Full amount of a record split with debts, before the shares came out of it. Undefined when the record isn't split
   */
  total?: Money
  /**
   * Name of the wallet a transfer to another wallet goes to or comes from. Undefined when this device doesn't hold that wallet
   */
  peerWallet?: string
}>()

const { t, locale } = useI18n()

const transfer = computed(() =>
  isTransfer(props.category, props.record.transferId),
)

const description = computed(() =>
  [props.record.description, props.record.payee].filter(Boolean).join(' - '),
)

const title = computed(() => {
  // transfers show a fixed name, not their category's name
  if (props.record.transferId) {
    return t('general.transfer')
  }
  if (props.record.peerWalletId) {
    const sends = moneySign(props.record.value) < 0
    if (props.peerWallet === undefined) {
      return sends
        ? t('general.transferToOtherWallet')
        : t('general.transferFromOtherWallet')
    }
    return sends
      ? t('general.transferToWallet', { wallet: props.peerWallet })
      : t('general.transferFromWallet', { wallet: props.peerWallet })
  }
  if (transfer.value) {
    return t('general.transferOutside')
  }
  return props.category?.name ?? t('general.unknownCategory')
})

const color = computed(() => props.category?.color ?? '#333')
const icon = computed(
  () => props.category?.icon ?? 'material-symbols:question-mark-rounded',
)

/**
 * Chip on the category icon of a record made by a planned payment or split from another record
 */
const chip = computed(() => {
  if (props.record.plannedId !== null) {
    return 'planned'
  }
  if (props.record.shareOf !== null) {
    return 'share'
  }
  return null
})

const date = computed(() =>
  DateTime.fromJSDate(props.record.datetime)
    .reconfigure({ locale: locale.value })
    .toLocaleString({
      month: 'short',
      day: 'numeric',
      // don't show the year if it's the current year
      year:
        new Date().getFullYear() === props.record.datetime.getFullYear()
          ? undefined
          : 'numeric',
    }),
)
</script>

<template>
  <div class="flex w-full gap-4">
    <CategoryChipIcon :icon="icon" :color="color" :chip="chip" />
    <div class="flex min-w-0 grow flex-col text-start">
      <span class="font-medium">{{ title }}</span>
      <span>{{ account.name }}</span>
      <span v-if="description" class="italic">"{{ description }}"</span>
      <ul class="flex flex-wrap gap-2">
        <LabelBadge v-for="label of labels" :key="label.id" :label="label" />
      </ul>
    </div>
    <div class="flex shrink-0 flex-col text-end">
      <Money
        :amount="record.value"
        :currency="account.currency"
        :decimals="account.decimals"
        class="font-medium"
      />
      <span class="text-muted text-sm">{{ date }}</span>
      <!-- the full amount is what a bank statement shows, so a split record can be found by it -->
      <span
        v-if="total !== undefined"
        class="text-muted flex items-center justify-end gap-1 text-sm"
      >
        <UIcon name="material-symbols:call-split-rounded" class="size-4" />
        <span class="sr-only">{{ $t('components.recordItem.total') }}</span>
        <Money
          :colored="false"
          :amount="total"
          :currency="account.currency"
          :decimals="account.decimals"
        />
      </span>
    </div>
  </div>
</template>
