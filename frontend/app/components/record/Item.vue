<script setup lang="ts">
import { DateTime } from 'luxon'
import type { AccountWithBalance } from '~/composables/useWalletData'
import * as schema from '~/db/schema'
import { useBlackText } from '~/utils'

const props = defineProps<{
  record: schema.Record
  account: AccountWithBalance
  category: schema.Category | undefined
  labels: schema.Label[]
}>()

const { t, locale } = useI18n()

// both halves of a transfer carry the wallet's `transfers` category, but the entry reads as a transfer rather than as that category
const transfer = computed(() => Boolean(props.record.transferId))

const description = computed(() =>
  [props.record.description, props.record.payee].filter(Boolean).join(' - '),
)

const title = computed(() =>
  transfer.value
    ? t('components.recordItem.transfer')
    : (props.category?.name ?? t('components.recordItem.unknownCategory')),
)

const color = computed(() => props.category?.color ?? '#333333')
const icon = computed(
  () => props.category?.icon ?? 'material-symbols:question-mark-rounded',
)

const date = computed(() =>
  DateTime.fromJSDate(props.record.datetime)
    .reconfigure({ locale: locale.value })
    // TODO: don't show the year if current year
    .toLocaleString({ month: 'short', day: 'numeric', year: 'numeric' }),
)
</script>

<template>
  <div class="flex w-full gap-4">
    <div
      class="flex size-10 shrink-0 items-center justify-center rounded-full"
      :style="{ backgroundColor: color }"
    >
      <UIcon
        :name="transfer ? 'material-symbols:sync-alt-outline-rounded' : icon"
        class="text-xl"
        :class="useBlackText(color) ? 'text-black' : 'text-white'"
      />
    </div>
    <div class="flex grow flex-col text-left">
      <span class="font-medium">{{ title }}</span>
      <span>{{ account.name }}</span>
      <span v-if="description" class="italic">"{{ description }}"</span>
      <ul class="flex flex-wrap gap-2">
        <li
          v-for="label of labels"
          :key="label.id"
          class="rounded-lg px-3 py-1 text-sm"
          :style="{ backgroundColor: label.color }"
          :class="useBlackText(label.color) ? 'text-black' : 'text-white'"
        >
          {{ label.name }}
        </li>
      </ul>
    </div>
    <div class="flex shrink-0 flex-col text-right">
      <Money :amount="record.value" :currency="account.currency" />
      <!-- TODO maybe: intermediary value -->
      <span class="text-muted text-sm">{{ date }}</span>
    </div>
  </div>
</template>
