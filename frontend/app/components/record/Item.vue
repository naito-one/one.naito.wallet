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
  if (transfer.value) {
    return t('general.transferOutside')
  }
  return props.category?.name ?? t('general.unknownCategory')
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
    <UChip
      :show="record.plannedId !== null"
      size="3xl"
      inset
      class="shrink-0 self-start"
      color="neutral"
      :ui="{ base: 'size-5 translate-x-1 -translate-y-1 rtl:-translate-x-1' }"
    >
      <div
        class="flex size-10 items-center justify-center rounded-full"
        :style="{ backgroundColor: color }"
      >
        <UIcon
          :name="icon"
          :class="useBlackText(color) ? 'text-black' : 'text-white'"
        />
      </div>
      <template #content>
        <UIcon
          name="material-symbols:date-range-outline-rounded"
          class="size-3.5"
        />
      </template>
      <span v-if="record.plannedId !== null" class="sr-only">
        {{ $t('components.recordItem.planned') }}
      </span>
    </UChip>
    <div class="flex grow flex-col text-start">
      <span class="font-medium">{{ title }}</span>
      <span>{{ account.name }}</span>
      <span v-if="description" class="italic">"{{ description }}"</span>
      <ul class="flex flex-wrap gap-2">
        <LabelBadge
          class="w-auto"
          v-for="label of labels"
          :key="label.id"
          :label="label"
        />
      </ul>
    </div>
    <div class="flex shrink-0 flex-col text-end">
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
