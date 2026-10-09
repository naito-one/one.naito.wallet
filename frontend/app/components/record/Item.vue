<script setup lang="ts">
import { DateTime } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { isTransfer } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  record: schema.Record
  account: AccountWithBalance
  category: schema.Category | undefined
  labels: schema.Label[]
}>()

const { t, locale } = useI18n()

// both halves of a transfer carry the wallet's `transfers` category, but the entry reads as a transfer rather than as that category
const transfer = computed(() =>
  isTransfer(props.category, props.record.transferId),
)

const description = computed(() =>
  [props.record.description, props.record.payee].filter(Boolean).join(' - '),
)

const title = computed(() => {
  // a transfer is named by the app rather than by its category, so it reads the same whatever the wallet calls that category
  if (props.record.transferId) {
    return t('general.transfer')
  }
  if (transfer.value) {
    return t('general.transferOutside')
  }
  return props.category?.name ?? t('components.recordItem.unknownCategory')
})

const color = computed(() => props.category?.color ?? '#333')
const icon = computed(
  () => props.category?.icon ?? 'material-symbols:question-mark-rounded',
)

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
    <div
      class="flex size-10 shrink-0 items-center justify-center rounded-full"
      :style="{ backgroundColor: color }"
    >
      <UIcon
        :name="icon"
        :class="useBlackText(color) ? 'text-black' : 'text-white'"
      />
    </div>
    <div class="flex grow flex-col text-left">
      <span class="font-medium">{{ title }}</span>
      <span>{{ account.name }}</span>
      <span v-if="description" class="italic">"{{ description }}"</span>
      <ul class="flex flex-wrap gap-2">
        <LabelBadge v-for="label of labels" :key="label.id" :label="label" />
      </ul>
    </div>
    <div class="flex shrink-0 flex-col text-right">
      <Money
        :amount="record.value"
        :currency="account.currency"
        class="font-medium"
      />
      <!-- TODO maybe: intermediary value -->
      <span class="text-muted text-sm">{{ date }}</span>
    </div>
  </div>
</template>
