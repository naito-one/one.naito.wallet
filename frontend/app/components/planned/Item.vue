<script setup lang="ts">
import { DateTime } from 'luxon'
import type { PlannedWithSchedule } from '~/composables/useWalletPlanned'
import * as schema from '~/db/schema'
import { isTransfer } from '~/lib/categories'
import { DEFAULT_CURRENCY } from '~/lib/currencies'
import type { Money } from '~/lib/money'

const props = defineProps<{
  planned: PlannedWithSchedule
  category: schema.Category | undefined
  account: schema.Account | undefined
  /**
   * True once every record that settles an occurrence is loaded and written. We hide the pending count until then
   */
  pendingKnown: boolean
  /**
   * Amount to show instead of the planned payment's value, such as the part linked to one debt
   */
  amount?: Money
}>()

const { t, locale } = useI18n()
const { describePlanned } = useRecurrenceText()

const transfer = computed(() =>
  isTransfer(props.category, props.planned.toAccountId),
)

/**
 * Description of the planned payment, or a default name if it has none
 */
const name = computed(
  () => props.planned.description || t('components.plannedItem.unnamed'),
)

const recurrence = computed(() => describePlanned(props.planned))

const title = computed(() => {
  if (transfer.value) {
    return props.planned.toAccountId
      ? t('general.transfer')
      : t('general.transferOutside')
  }
  return props.category?.name ?? t('general.unknownCategory')
})

const color = computed(() => props.category?.color ?? '#333')
const icon = computed(
  () => props.category?.icon ?? 'material-symbols:question-mark-rounded',
)

const date = computed(() => {
  const next = props.planned.nextDate
  if (!next) {
    return null
  }
  return DateTime.fromJSDate(next)
    .reconfigure({ locale: locale.value })
    .toLocaleString({
      month: 'short',
      day: 'numeric',
      // don't show the year if it's the current year
      year:
        new Date().getFullYear() === next.getFullYear() ? undefined : 'numeric',
    })
})

const pending = computed(() => Math.min(99, props.planned.pending.length))
</script>

<template>
  <div class="flex w-full gap-4">
    <UChip
      :text="pending"
      :show="pendingKnown && planned.pending.length > 0"
      size="3xl"
      inset
      class="shrink-0 self-start"
      :ui="{
        base: 'size-5 translate-x-1 -translate-y-1 rtl:-translate-x-1 rtl:left-0 rtl:right-[unset]!',
      }"
    >
      <CategoryIcon :icon="icon" :color="color" class="size-10" />
      <span v-if="pendingKnown && planned.pending.length > 0" class="sr-only">
        {{ $t('components.plannedItem.waiting', planned.pending.length) }}
      </span>
    </UChip>
    <div class="flex min-w-0 grow flex-col text-start">
      <span class="font-medium">{{ name }}</span>
      <span class="text-muted"
        >{{ date ? recurrence : $t('components.plannedItem.ended') }} ·
        {{ title }}</span
      >
      <ul
        v-if="planned.autoValidate || planned.labels.length"
        class="mt-2 flex flex-wrap gap-2"
      >
        <UBadge
          v-if="planned.autoValidate"
          :label="$t('components.plannedItem.autoValidates')"
          color="primary"
          size="lg"
          class="text-inverted! bg-none!"
          icon="material-symbols:autoplay-rounded"
        />
        <LabelBadge
          v-for="label of planned.labels"
          :key="label.id"
          :label="label"
        />
      </ul>
    </div>
    <div class="flex shrink-0 flex-col justify-center text-end">
      <Money
        :colored="false"
        :amount="amount ?? planned.value"
        :currency="account?.currency ?? DEFAULT_CURRENCY"
        :decimals="account?.decimals ?? 2"
        class="font-medium"
      />
      <span
        v-if="date"
        :class="['text-sm', planned.overdue ? 'text-warning' : 'text-muted']"
        >{{ date }}</span
      >
    </div>
  </div>
</template>
