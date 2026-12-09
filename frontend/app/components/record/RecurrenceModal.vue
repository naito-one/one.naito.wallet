<script setup lang="ts">
import { DateTime, Info } from 'luxon'
import * as z from 'zod'
import { WEEK_KEYS } from '~/composables/useRecurrenceText'
import {
  startingRecurrence,
  WEEKDAYS,
  weekdayOf,
  weekOfMonth,
  type Recurrence,
  type WeekdayCode,
} from '~/lib/recurrence'

const props = defineProps<{
  /**
   * Recurrence to edit, or null to start from one following the start date
   */
  recurrence: Recurrence | null
  start: Date
  /**
   * Time zone the rule is expanded in
   */
  zone: string
}>()

const emit = defineEmits<{ choose: [recurrence: Recurrence] }>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t, locale } = useI18n()
const { weekdayName } = useRecurrenceText()

const state = reactive<Recurrence>(startingRecurrence(props.start, props.zone))
useRevalidatedForm(state)

watch(open, () => {
  Object.assign(
    state,
    props.recurrence ?? startingRecurrence(props.start, props.zone),
  )
})

const startDay = computed(() =>
  DateTime.fromJSDate(props.start, { zone: props.zone }),
)

watch(
  () => state.ending,
  (ending) => {
    if (ending === 'until' && state.until === null) {
      state.until = startDay.value.toISODate()!
    }
    if (ending === 'count' && state.count === null) {
      state.count = 2
    }
  },
)

const count = z.coerce
  .number({ error: t('validation.number') })
  .int({ error: t('validation.count') })
  .min(1, { error: t('validation.count') })

const formSchema = computed(() =>
  z.object({
    interval: count,
    weekdays:
      state.frequency === 'weekly'
        ? z.array(z.string()).nonempty({ error: t('validation.nonempty') })
        : z.array(z.string()),
    until:
      state.ending === 'until'
        ? z
            .string({ error: t('validation.nonempty') })
            .refine((until) => until >= startDay.value.toISODate()!, {
              error: t('components.recordRecurrenceModal.untilBeforeStart'),
            })
        : z.unknown(),
    count: state.ending === 'count' ? count : z.unknown(),
  }),
)

const frequencyItems = computed(() =>
  (['daily', 'weekly', 'monthly', 'yearly'] as const).map((frequency) => ({
    value: frequency,
    label: t(
      `components.recordRecurrenceModal.periods.${frequency}`,
      Number(state.interval) || 1,
    ),
  })),
)

const weekdayItems = computed(() => {
  const short = Info.weekdays('short', { locale: locale.value })
  return WEEKDAYS.map((day, index) => ({
    value: day,
    short: short[index]!,
    label: weekdayName(day),
  }))
})

/**
 * Add or remove a weekday, keeping them in the order of the week
 */
function toggleWeekday(day: WeekdayCode) {
  const days = new Set(state.weekdays)
  if (!days.delete(day)) {
    days.add(day)
  }
  state.weekdays = WEEKDAYS.filter((one) => days.has(one))
}

const monthlyItems = computed(() => [
  {
    value: 'day',
    label: t('components.recordRecurrenceModal.sameDay', {
      day: startDay.value.day,
    }),
  },
  {
    value: 'weekday',
    label: t(
      `components.recordRecurrenceModal.sameWeekday.${WEEK_KEYS[weekOfMonth(props.start, props.zone)]}`,
      { weekday: weekdayName(weekdayOf(props.start, props.zone)) },
    ),
  },
])

const endingItems = computed(() =>
  (['never', 'until', 'count'] as const).map((ending) => ({
    value: ending,
    label: t(`components.recordRecurrenceModal.endings.${ending}`),
  })),
)

function onSubmit() {
  emit('choose', {
    ...state,
    weekdays: [...state.weekdays],
    until: state.ending === 'until' ? state.until : null,
    interval: Number(state.interval),
    count: state.ending === 'count' ? Number(state.count) : null,
  })
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.recordRecurrenceModal.title')"
  >
    <template #body>
      <UForm ref="form" :schema="formSchema" :state="state" @submit="onSubmit">
        <UFormField
          required
          :label="$t('components.recordRecurrenceModal.every')"
          name="interval"
        >
          <div class="flex gap-2">
            <UInput
              v-model="state.interval"
              type="number"
              min="1"
              step="1"
              class="w-24"
            />
            <TouchSelect
              v-model="state.frequency"
              :items="frequencyItems"
              class="flex-1"
            />
          </div>
        </UFormField>

        <UFormField
          v-if="state.frequency === 'weekly'"
          required
          :label="$t('components.recordRecurrenceModal.weekdays')"
          name="weekdays"
          class="mt-2"
        >
          <div class="flex gap-1">
            <UButton
              v-for="item of weekdayItems"
              :key="item.value"
              :variant="state.weekdays.includes(item.value) ? 'solid' : 'soft'"
              :color="
                state.weekdays.includes(item.value) ? 'secondary' : 'neutral'
              "
              :aria-label="item.label"
              :aria-pressed="state.weekdays.includes(item.value)"
              class="flex-1 justify-center rounded-full px-0 text-sm"
              @click="toggleWeekday(item.value)"
            >
              {{ item.short }}
            </UButton>
          </div>
        </UFormField>

        <URadioGroup
          v-if="state.frequency === 'monthly'"
          v-model="state.monthlyBy"
          :items="monthlyItems"
          class="mt-4"
        />

        <UFormField
          required
          :label="$t('components.recordRecurrenceModal.ending')"
          name="ending"
          :error-pattern="/^(until|count)$/"
          class="mt-4"
        >
          <div class="flex gap-2">
            <TouchSelect
              v-model="state.ending"
              :items="endingItems"
              :ui="{ content: 'w-max min-w-(--reka-select-trigger-width)' }"
              class="h-9 min-w-0 flex-1"
            />
            <DateInput
              v-if="state.ending === 'until'"
              v-model.nullable="state.until"
              type="date"
              :min="startDay.toISODate()!"
              :aria-label="$t('components.recordRecurrenceModal.until')"
              class="w-40"
            />
            <UInput
              v-if="state.ending === 'count'"
              v-model="state.count"
              type="number"
              min="1"
              step="1"
              :aria-label="$t('components.recordRecurrenceModal.count')"
              class="w-24"
            />
          </div>
        </UFormField>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="soft"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block>
            {{ $t('components.recordRecurrenceModal.done') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
