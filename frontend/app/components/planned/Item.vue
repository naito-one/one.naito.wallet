<script setup lang="ts">
import { DateTime } from 'luxon'
import type { PlannedWithSchedule } from '~/composables/useWalletPlanned'
import * as schema from '~/db/schema'
import { isTransfer } from '~/lib/categories'
import { recurrenceKey } from '~/lib/recurrence'
import { useBlackText } from '~/utils'

const props = defineProps<{
  planned: PlannedWithSchedule
  category: schema.Category | undefined
  currency: string
}>()

const { t, locale } = useI18n()

const transfer = computed(() =>
  isTransfer(props.category, props.planned.toAccountId),
)

/**
 * What the entry is called, which is its description where it has one
 *
 * A one-time planned payment needs no description, so the app names it rather than storing a name the user never wrote
 */
const name = computed(
  () => props.planned.name || t('components.plannedItem.unnamed'),
)

/**
 * How often it comes round, which a rule the form did not write is shown as its own text
 */
const recurrence = computed(() => {
  const rule = props.planned.recurrenceRule
  if (!rule) {
    return t('components.plannedItem.once')
  }
  const key = recurrenceKey(rule)
  return key ? t(`components.recordFormModal.recurrences.${key}`) : rule
})

const title = computed(() => {
  if (transfer.value) {
    return props.planned.toAccountId
      ? t('general.transfer')
      : t('general.transferOutside')
  }
  return props.category?.name ?? t('components.recordItem.unknownCategory')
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
      <span class="font-medium">{{ name }}</span>
      <span class="text-muted text-sm">{{ recurrence }} · {{ title }}</span>
      <ul class="flex flex-wrap gap-2">
        <LabelBadge
          v-for="label of planned.labels"
          :key="label.id"
          :label="label"
        />
      </ul>
    </div>
    <div class="flex shrink-0 flex-col text-right">
      <Money
        :colored="false"
        :amount="planned.value"
        :currency="currency"
        class="font-medium"
      />
      <span v-if="date" class="text-muted text-sm">{{ date }}</span>
      <UBadge
        v-if="planned.pending.length > 0"
        color="warning"
        variant="subtle"
        size="sm"
        class="mt-1"
      >
        {{ $t('components.plannedItem.waiting', planned.pending.length) }}
      </UBadge>
    </div>
  </div>
</template>
